// import "dotenv/config";
// import express from "express";
// import cors from "cors";
// import { createProxyMiddleware } from "http-proxy-middleware";

// const app = express();

// const origins = (process.env.ORIGINS || "http://localhost:5173")
//   .split(",")
//   .map((origin) => origin.trim());

// app.use(
//   cors({
//     origin: origins,
//     credentials: true,
//   })
// );

// // Gateway health check
// app.get("/", (_req, res) => {
//   res.send("API Gateway is Live!");
// });

// // 1. User / Authentication Service
// app.use(
//   "/api/auth",
//   (req, _res, next) => {
//     console.log(
//       `[Gateway] Proxying ${req.method} request from ${req.originalUrl} -> ${process.env.USER_SERVICE_URL}`
//     );
//     next();
//   },
//   createProxyMiddleware({
//     target: process.env.USER_SERVICE_URL,
//     changeOrigin: true,
//     onError: (err, req, res) => {
//       console.error(
//         `[Gateway Proxy Error] Failed to reach User Service at ${process.env.USER_SERVICE_URL}:`,
//         err.message
//       );
//       res.status(502).json({ error: "User Service unavailable" });
//     },
//   })
// );

// // 2. Project Service & Multi-Tenant Runtime Fallback
// app.use(
//   "/api/projects",
//   createProxyMiddleware({
//     target: process.env.PROJECT_SERVICE_URL,
//     changeOrigin: true,
//   })
// );

// app.use(
//   "/runtime",
//   createProxyMiddleware({
//     target: process.env.PROJECT_SERVICE_URL,
//     changeOrigin: true,
//   })
// );

// // 3. Payment Service
// app.use(
//   "/api/payment",
//   createProxyMiddleware({
//     target: process.env.PAYMENT_SERVICE_URL,
//     changeOrigin: true,
//   })
// );

// // // 4. Marketplace Service (Port 4004)
// // app.use(
// //   "/api/marketplace",
// //   createProxyMiddleware({
// //     target: process.env.MARKETPLACE_SERVICE_URL || "http://localhost:4004",
// //     changeOrigin: true,
// //     pathRewrite: (path) => `/api/marketplace${path}`,
// //   })
// // );

// // 5. Agent AI Service (Port 8000)
// app.use(
//   createProxyMiddleware({
//     target: process.env.AGENT_SERVICE_URL || "http://localhost:8000",
//     changeOrigin: true,
//     pathFilter: ["/api/agent", "/api/chat", "/api/integrations", "/api/rag"],
//   })
// );

// // 6. Executor Sandbox Service (Port 4005 so it doesn't collide with Marketplace on 4004)
// const EXECUTOR_SERVICE_URL =
//   process.env.EXECUTOR_SERVICE_URL || "http://localhost:4005";

// app.use(
//   "/api/executor",
//   createProxyMiddleware({
//     target: EXECUTOR_SERVICE_URL,
//     changeOrigin: true,
//     pathRewrite: { "^/api/executor": "" },
//   })
// );

// // 7. Executor Socket.IO & WebSocket Proxy for xterm.js Terminal
// const executorSocketProxy = createProxyMiddleware({
//   target: EXECUTOR_SERVICE_URL,
//   changeOrigin: true,
//   ws: true,
// });
// app.use("/socket.io", executorSocketProxy);

// const port = process.env.PORT || 3000;

// const server = app.listen(port, () => {
//   console.log(`API Gateway running at http://localhost:${port}`);
// });

// // Forward WebSocket upgrade handshake for Socket.IO (/socket.io)
// server.on("upgrade", (req, socket, head) => {
//   if (req.url && req.url.startsWith("/socket.io")) {
//     executorSocketProxy.upgrade(req, socket, head);
//   }
// });


import "dotenv/config";
import express from "express";
import cors from "cors";
import { createProxyMiddleware } from "http-proxy-middleware";

const app = express();

const origins = (process.env.ORIGINS || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim());

app.use(
  cors({
    origin: origins,
    credentials: true,
  })
);

// Gateway health check
app.get("/", (_req, res) => {
  res.send("API Gateway is Live!");
});

// 1. User / Authentication Service
app.use(
  "/api/auth",
  (req, _res, next) => {
    console.log(
      `[Gateway] Proxying ${req.method} request from ${req.originalUrl} -> ${process.env.USER_SERVICE_URL}`
    );
    next();
  },
  createProxyMiddleware({
    target: process.env.USER_SERVICE_URL,
    changeOrigin: true,
    onError: (err, req, res) => {
      console.error(
        `[Gateway Proxy Error] Failed to reach User Service at ${process.env.USER_SERVICE_URL}:`,
        err.message
      );
      res.status(502).json({ error: "User Service unavailable" });
    },
  })
);

// // 2. Project Service & Multi-Tenant Runtime Fallback
// app.use(
//   "/api/projects",
//   createProxyMiddleware({
//     target: process.env.PROJECT_SERVICE_URL,
//     changeOrigin: true,
//   })
// );

// 2. Project Service & SSE Stream Proxy
const PROJECT_SERVICE_URL =
  process.env.PROJECT_SERVICE_URL || "http://localhost:4002";

app.use(
  "/api/projects",
  (req, _res, next) => {
    console.log(
      `[Gateway] Proxying ${req.method} ${req.originalUrl} -> ${PROJECT_SERVICE_URL}`
    );
    next();
  },
  createProxyMiddleware({
    target: PROJECT_SERVICE_URL,
    changeOrigin: true,
    proxyTimeout: 0,
    timeout: 0,
    onProxyRes: (proxyRes, req) => {
      if (req.originalUrl.endsWith("/stream")) {
        proxyRes.headers["cache-control"] = "no-cache, no-transform";
        proxyRes.headers["x-accel-buffering"] = "no";
        proxyRes.headers["connection"] = "keep-alive";
      }
    },
    onError: (err, req, res) => {
      console.error(
        `[Gateway Proxy Error] Failed to reach Project Service at ${PROJECT_SERVICE_URL} for ${req.originalUrl}:`,
        err.message
      );
      if (!res.headersSent) {
        res.status(502).json({
          error: "Project Service unavailable",
          target: PROJECT_SERVICE_URL,
          detail: err.message,
        });
      }
    },
  })
);

app.use(
  "/runtime",
  createProxyMiddleware({
    target: process.env.PROJECT_SERVICE_URL,
    changeOrigin: true,
  })
);

// 3. Payment Service
app.use(
  "/api/payment",
  createProxyMiddleware({
    target: process.env.PAYMENT_SERVICE_URL,
    changeOrigin: true,
  })
);

// 4. Marketplace Service (Port 4005)
const MARKETPLACE_SERVICE_URL =
  process.env.MARKETPLACE_SERVICE_URL || "http://localhost:4005";

app.use(
  "/api/marketplace",
  (req, _res, next) => {
    console.log(
      `[Gateway] Proxying ${req.method} request from ${req.originalUrl} -> ${MARKETPLACE_SERVICE_URL}`
    );
    next();
  },
  createProxyMiddleware({
    target: MARKETPLACE_SERVICE_URL,
    changeOrigin: true,
    pathRewrite: (path) => `/api/marketplace${path}`,
    onError: (err, _req, res) => {
      console.error(
        `[Gateway Proxy Error] Failed to reach Marketplace Service at ${MARKETPLACE_SERVICE_URL}:`,
        err.message
      );
      res.status(502).json({ error: "Marketplace Service unavailable" });
    },
  })
);

// 5. Agent AI Service (Port 8000)
app.use(
  createProxyMiddleware({
    target: process.env.AGENT_SERVICE_URL || "http://localhost:8000",
    changeOrigin: true,
    pathFilter: ["/api/agent", "/api/chat", "/api/integrations", "/api/rag"],
  })
);

// 6. Executor Sandbox Service (Port 4004 per gateway/.env)
const EXECUTOR_SERVICE_URL =
  process.env.EXECUTOR_SERVICE_URL || "http://localhost:4004";

app.use(
  "/api/executor",
  createProxyMiddleware({
    target: EXECUTOR_SERVICE_URL,
    changeOrigin: true,
    pathRewrite: { "^/api/executor": "" },
  })
);

// 7. Executor Socket.IO & WebSocket Proxy for xterm.js Terminal
const executorSocketProxy = createProxyMiddleware({
  target: EXECUTOR_SERVICE_URL,
  changeOrigin: true,
  ws: true,
});
app.use("/socket.io", executorSocketProxy);

// 8. VibeFusion Multi-Model AI Service (Port 4006)
// 8. VibeFusion Multi-Model AI Service (Port 4006)
const VIBEFUSION_SERVICE_URL =
  process.env.VIBEFUSION_SERVICE_URL || "http://localhost:4006";

app.use(
  "/api/vibefusion",
  (req, _res, next) => {
    console.log(
      `[Gateway] Proxying ${req.method} ${req.originalUrl} -> ${VIBEFUSION_SERVICE_URL}`
    );
    next();
  },
  createProxyMiddleware({
    target: VIBEFUSION_SERVICE_URL,
    changeOrigin: true,
    proxyTimeout: 0,
    timeout: 0,
    pathRewrite: (path) => `/api/fusion${path}`,
    onProxyRes: (proxyRes) => {
      proxyRes.headers["cache-control"] = "no-cache, no-transform";
      proxyRes.headers["x-accel-buffering"] = "no";
      proxyRes.headers["connection"] = "keep-alive";
    },
    onError: (err, _req, res) => {
      console.error(
        `[Gateway Proxy Error] Failed to reach VibeFusion Service at ${VIBEFUSION_SERVICE_URL}:`,
        err.message
      );
      if (!res.headersSent) {
        res.status(502).json({ error: "VibeFusion Service unavailable" });
      }
    },
  })
);

const port = process.env.PORT || 3000;

const server = app.listen(port, () => {
  console.log(`API Gateway running at http://localhost:${port}`);
});

// Forward WebSocket upgrade handshake for Socket.IO (/socket.io)
server.on("upgrade", (req, socket, head) => {
  if (req.url && req.url.startsWith("/socket.io")) {
    executorSocketProxy.upgrade(req, socket, head);
  }
});