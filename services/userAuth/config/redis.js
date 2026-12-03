// // import 'dotenv/config';
// // import { createClient } from 'redis';

// // const redisClient = createClient({
// //     url: process.env.REDIS_URL
// // });

// // redisClient.on('error', (err) => {
// //     console.log('Redis Error:', err);
// // });

// // const connectRedis = async () => {
// //     await redisClient.connect();
// //     console.log('Redis Connected Successfully!');
// // };

// // export { redisClient, connectRedis };
// import 'dotenv/config';
// import { createClient } from 'redis';

// const memoryStore = new Map();
// let isRedisConnected = false;
// let lastErrorLog = 0;

// const rawClient = createClient({
//   url: process.env.REDIS_URL,
//   socket: {
//     connectTimeout: 5000,
//     reconnectStrategy: (retries) => {
//       // Back off up to 30s instead of flooding DNS on network drops
//       return Math.min(retries * 1000, 30000);
//     },
//   },
// });

// rawClient.on('ready', () => {
//   isRedisConnected = true;
//   console.log('Redis Connected Successfully!');
// });

// rawClient.on('end', () => {
//   isRedisConnected = false;
// });

// rawClient.on('error', (err) => {
//   isRedisConnected = false;
//   const now = Date.now();
//   // Throttle error logs to once every 15 seconds
//   if (now - lastErrorLog > 15000) {
//     lastErrorLog = now;
//     console.warn(`[Redis Offline - Using Memory Fallback]: ${err.code || err.message}`);
//   }
// });

// // Proxy wrapper so existing redisClient.get / set / setEx / del calls never fail offline
// const redisClient = new Proxy(rawClient, {
//   get(target, prop) {
//     if (!isRedisConnected) {
//       if (prop === 'get') {
//         return async (key) => memoryStore.get(key) ?? null;
//       }
//       if (prop === 'set') {
//         return async (key, val) => {
//           memoryStore.set(key, val);
//           return 'OK';
//         };
//       }
//       if (prop === 'setEx' || prop === 'setex') {
//         return async (key, _ttl, val) => {
//           memoryStore.set(key, val);
//           return 'OK';
//         };
//       }
//       if (prop === 'del') {
//         return async (key) => (memoryStore.delete(key) ? 1 : 0);
//       }
//     }
//     const value = target[prop];
//     return typeof value === 'function' ? value.bind(target) : value;
//   },
// });

// const connectRedis = async () => {
//   if (!process.env.REDIS_URL) {
//     console.warn('[Redis] REDIS_URL not set — using in-memory fallback.');
//     return;
//   }
//   try {
//     await rawClient.connect();
//   } catch (err) {
//     console.warn(`[Redis] Initial connect failed (${err.code || err.message}) — running with in-memory fallback.`);
//   }
// };

// export { redisClient, connectRedis };



import 'dotenv/config';
import { createClient } from 'redis';

const memoryStore = new Map(); // key -> { value, expiresAt: number | null }
let isRedisConnected = false;
let lastErrorLog = 0;

function setMemoryItem(key, val, ttlSeconds = null) {
  const expiresAt =
    typeof ttlSeconds === 'number' && ttlSeconds > 0
      ? Date.now() + ttlSeconds * 1000
      : null;
  memoryStore.set(key, { value: String(val), expiresAt });
}

function getMemoryItem(key) {
  const entry = memoryStore.get(key);
  if (!entry) return null;
  if (entry.expiresAt !== null && Date.now() >= entry.expiresAt) {
    memoryStore.delete(key);
    return null;
  }
  return entry.value;
}

const rawClient = createClient({
  url: process.env.REDIS_URL,
  socket: {
    connectTimeout: 5000,
    reconnectStrategy: (retries) => Math.min(retries * 1000, 30000),
  },
});

rawClient.on('ready', () => {
  isRedisConnected = true;
  console.log('Redis Connected Successfully!');
});

rawClient.on('end', () => {
  isRedisConnected = false;
});

rawClient.on('error', (err) => {
  isRedisConnected = false;
  const now = Date.now();
  if (now - lastErrorLog > 15000) {
    lastErrorLog = now;
    console.warn(`[Redis Offline - Using Memory Fallback]: ${err.code || err.message}`);
  }
});

const redisClient = new Proxy(rawClient, {
  get(target, prop) {
    if (!isRedisConnected) {
      if (prop === 'get') {
        return async (key) => getMemoryItem(key);
      }
      if (prop === 'set') {
        // Supports: set(key, val, { EX: 300 }) AND set(key, val, 'EX', 300)
        return async (key, val, arg3, arg4) => {
          let ttl = null;
          if (arg3 && typeof arg3 === 'object' && typeof arg3.EX === 'number') {
            ttl = arg3.EX;
          } else if (typeof arg3 === 'string' && arg3.toUpperCase() === 'EX' && typeof arg4 === 'number') {
            ttl = arg4;
          }
          setMemoryItem(key, val, ttl);
          return 'OK';
        };
      }
      if (prop === 'setEx' || prop === 'setex') {
        return async (key, ttl, val) => {
          setMemoryItem(key, val, ttl);
          return 'OK';
        };
      }
      if (prop === 'del') {
        return async (key) => (memoryStore.delete(key) ? 1 : 0);
      }
      if (prop === 'ttl') {
        return async (key) => {
          const entry = memoryStore.get(key);
          if (!entry) return -2;
          if (entry.expiresAt !== null && Date.now() >= entry.expiresAt) {
            memoryStore.delete(key);
            return -2;
          }
          if (entry.expiresAt === null) return -1;
          return Math.max(0, Math.ceil((entry.expiresAt - Date.now()) / 1000));
        };
      }
    }
    const value = target[prop];
    return typeof value === 'function' ? value.bind(target) : value;
  },
});

const connectRedis = async () => {
  if (!process.env.REDIS_URL) {
    console.warn('[Redis] REDIS_URL not set — using in-memory fallback.');
    return;
  }
  try {
    await rawClient.connect();
  } catch (err) {
    console.warn(`[Redis] Initial connect failed (${err.code || err.message}) — running with in-memory fallback.`);
  }
};

export { redisClient, connectRedis };