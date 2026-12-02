

// import "dotenv/config";
// import http from "http";
// import express from "express";
// import cors from "cors";
// import { Server as SocketIOServer } from "socket.io";
// import sandboxRoutes from "./routes/sandboxRoutes.js";
// import { registerTerminalSocket } from "./services/terminalSocket.js";

// const ALLOWED_ORIGINS = [
//   "http://localhost:5173",
//   "http://127.0.0.1:5173",
//   "http://localhost:3000",
// ];

// const corsOptions = {
//   origin(origin, callback) {
//     // Allow non-browser tools (curl/Postman/server-to-server) with no Origin header
//     if (!origin || ALLOWED_ORIGINS.includes(origin)) {
//       return callback(null, true);
//     }
//     return callback(new Error(`Origin not allowed by CORS: ${origin}`));
//   },
//   credentials: true,
// };

// const app = express();
// app.use(cors(corsOptions));
// app.options("*", cors(corsOptions));
// app.use(express.json({ limit: "10mb" }));

// app.get("/health", (_req, res) => {
//   res.json({ success: true, service: "Code Execution Service" });
// });

// app.use("/sandboxes", sandboxRoutes);

// const server = http.createServer(app);
// const io = new SocketIOServer(server, {
//   cors: corsOptions,
//   path: "/socket.io",
// });

// registerTerminalSocket(io);

// const PORT = process.env.PORT || 4004;
// server.listen(PORT, () => {
//   console.log(`Code Execution Service running on port ${PORT}`);
// });

import "dotenv/config";
import http from "http";
import express from "express";
import cors from "cors";
import { Server as SocketIOServer } from "socket.io";
import sandboxRoutes from "./routes/sandboxRoutes.js";
import { registerTerminalSocket } from "./services/terminalSocket.js";

const envOrigins = [
  process.env.FRONTEND_URL,
  ...(process.env.CORS_ORIGINS ? process.env.CORS_ORIGINS.split(",") : []),
]
  .map((url) => url?.trim().replace(/\/+$/, ""))
  .filter(Boolean);

const ALLOWED_ORIGINS = [
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "http://localhost:3000",
  ...envOrigins,
];

const corsOptions = {
  origin(origin, callback) {
    // Allow non-browser tools (curl/Postman/server-to-server) with no Origin header
    const normalizedOrigin = origin?.replace(/\/+$/, "");
    if (!normalizedOrigin || ALLOWED_ORIGINS.includes(normalizedOrigin)) {
      return callback(null, true);
    }
    return callback(new Error(`Origin not allowed by CORS: ${origin}`));
  },
  credentials: true,
};

const app = express();
app.use(cors(corsOptions));
app.use(express.json({ limit: "10mb" }));

app.get("/health", (_req, res) => {
  res.json({ success: true, service: "Code Execution Service" });
});

app.use("/sandboxes", sandboxRoutes);

const server = http.createServer(app);
const io = new SocketIOServer(server, {
  cors: corsOptions,
  path: "/socket.io",
});

registerTerminalSocket(io);

const PORT = process.env.PORT || 4004;
server.listen(PORT, () => {
  console.log(`Code Execution Service running on port ${PORT}`);
});