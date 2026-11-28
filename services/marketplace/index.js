// import "dotenv/config";
// import express from "express";
// import cors from "cors";
// import cookieParser from "cookie-parser";
// import connectDB from "./config/db.js";
// import { optionalAuth } from "./authMiddleware/optionalAuth.js";
// import routes from "./routes/index.js";

// const app = express();

// const allowedOrigins = (process.env.ORIGINS || process.env.CLIENT_URL || "http://localhost:5173")
//   .split(",")
//   .map((origin) => origin.trim());

// app.use(
//   cors({
//     origin: allowedOrigins,
//     credentials: true,
//   })
// );

// app.use(cookieParser());

// // Skip JSON/urlencoded parsing on multipart/form-data so multer can handle .zip uploads
// app.use((req, res, next) => {
//   const contentType = req.headers["content-type"] || "";
//   if (contentType.includes("multipart/form-data")) {
//     return next();
//   }
//   return express.json({ limit: "2mb" })(req, res, (err) => {
//     if (err) return next(err);
//     return express.urlencoded({ extended: true })(req, res, next);
//   });
// });

// // Optional gateway header check when INTERNAL_GATEWAY_SECRET is set
// app.use((req, res, next) => {
//   const expectedSecret = process.env.INTERNAL_GATEWAY_SECRET;
//   if (expectedSecret && req.headers["x-gateway-secret"] !== expectedSecret) {
//     return res.status(403).json({ error: "Forbidden: invalid gateway secret" });
//   }
//   return next();
// });

// app.use(optionalAuth);

// app.use("/api/marketplace", routes);
// app.use("/", routes);

// app.use((err, _req, res, _next) => {
//   console.error("[Marketplace Service Error]", err.message);

//   if (err?.code === "LIMIT_FILE_SIZE") {
//     return res.status(413).json({ error: "Uploaded archive exceeds maximum size" });
//   }

//   const status = Number(err?.statusCode || err?.status) || 500;
//   return res.status(status).json({ error: err?.message || "Internal server error" });
// });

// const PORT = Number(process.env.PORT) || 4005;

// app.listen(PORT, async () => {
//   console.log(`Marketplace Service running on port ${PORT}`);
//   try {
//     await connectDB();
//   } catch (err) {
//     console.error("[Marketplace Service] Failed to connect to MongoDB:", err.message);
//   }
// });


import "dotenv/config";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import connectDB from "./config/db.js";
import { optionalAuth } from "./authMiddleware/optionalAuth.js";
import routes from "./routes/index.js";

const app = express();

const allowedOrigins = (
  process.env.ORIGINS ||
  process.env.CLIENT_URL ||
  "http://localhost:5173"
)
  .split(",")
  .map((origin) => origin.trim());

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  })
);

app.use(cookieParser());

// Skip JSON/urlencoded parsing on multipart/form-data so multer can handle .zip uploads
app.use((req, res, next) => {
  const contentType = req.headers["content-type"] || "";
  if (contentType.includes("multipart/form-data")) {
    return next();
  }
  return express.json({ limit: "2mb" })(req, res, (err) => {
    if (err) return next(err);
    return express.urlencoded({ extended: true })(req, res, next);
  });
});

// Optional gateway header check when INTERNAL_GATEWAY_SECRET is set
app.use((req, res, next) => {
  const expectedSecret = process.env.INTERNAL_GATEWAY_SECRET;
  if (expectedSecret && req.headers["x-gateway-secret"] !== expectedSecret) {
    return res.status(403).json({ error: "Forbidden: invalid gateway secret" });
  }
  return next();
});

app.use(optionalAuth);

app.use("/api/marketplace", routes);
app.use("/", routes);

app.use((err, _req, res, _next) => {
  console.error("[Marketplace Service Error]", err.message);

  if (err?.code === "LIMIT_FILE_SIZE") {
    return res
      .status(413)
      .json({ error: "Uploaded archive exceeds maximum size" });
  }

  const status = Number(err?.statusCode || err?.status) || 500;
  return res
    .status(status)
    .json({ error: err?.message || "Internal server error" });
});

const PORT = Number(process.env.PORT) || 4005;

app.listen(PORT, async () => {
  console.log(`Marketplace Service running on port ${PORT}`);
  try {
    await connectDB();
  } catch (err) {
    console.error(
      "[Marketplace Service] Failed to connect to MongoDB:",
      err.message
    );
  }
});