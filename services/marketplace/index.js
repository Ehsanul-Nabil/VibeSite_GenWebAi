import dotenv from "dotenv";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import connectDB from "./config/db.js";
import { optionalAuth } from "./authMiddleware/optionalAuth.js";
import routes from "./routes/index.js";

dotenv.config();

const app = express();
const port = Number(process.env.PORT) || 4005;

app.use(
  cors({
    origin: process.env.CLIENT_URL || true,
    credentials: true,
  })
);
app.use(cookieParser());

// Skip JSON parsing on multipart/form-data so multer can stream .zip uploads cleanly
app.use((req, res, next) => {
  const contentType = req.headers["content-type"] || "";
  if (contentType.includes("multipart/form-data")) {
    return next();
  }
  return express.json({ limit: "2mb" })(req, res, next);
});

app.use((req, res, next) => {
  const contentType = req.headers["content-type"] || "";
  if (contentType.includes("multipart/form-data")) {
    return next();
  }
  return express.urlencoded({ extended: true })(req, res, next);
});

// Optional gateway header check when INTERNAL_GATEWAY_SECRET is configured
app.use((req, res, next) => {
  const expectedSecret = process.env.INTERNAL_GATEWAY_SECRET;
  if (expectedSecret) {
    const provided = req.headers["x-gateway-secret"];
    if (provided !== expectedSecret) {
      return res.status(403).json({
        success: false,
        error: {
          code: "INVALID_GATEWAY_SECRET",
          message: "Forbidden: invalid gateway secret",
        },
      });
    }
  }
  return next();
});

app.use(optionalAuth);

app.use("/api/marketplace", routes);
app.use("/", routes);

app.use((req, res) => {
  return res.status(404).json({
    success: false,
    error: {
      code: "ROUTE_NOT_FOUND",
      message: `Cannot ${req.method} ${req.originalUrl}`,
    },
  });
});

app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);

  if (err?.code === "LIMIT_FILE_SIZE") {
    return res.status(413).json({
      success: false,
      error: {
        code: "FILE_TOO_LARGE",
        message: "Uploaded archive exceeds the maximum allowed file size",
      },
    });
  }

  const statusCode = Number(err?.statusCode || err?.status) || 500;
  return res.status(statusCode).json({
    success: false,
    error: {
      code: err?.code || "INTERNAL_ERROR",
      message: err?.message || "Internal server error",
    },
  });
});

async function bootstrap() {
  await connectDB();
  app.listen(port, () => {
    console.log(`[marketplace] Service listening on port ${port}`);
  });
}

bootstrap().catch((err) => {
  console.error("[marketplace] Failed to start service:", err);
  process.exit(1);
});