import "dotenv/config";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import connectDb from "./config/db.js";
import fusionRoutes from "./routes/fusion.routes.js";

const app = express();

const allowedOrigins = (process.env.CLIENT_ORIGINS || process.env.ORIGINS || "http://localhost:5173")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

const PORT = Number(process.env.PORT || 4006);

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  })
);
app.use(cookieParser());
app.use(express.json({ limit: "2mb" }));

app.get("/health", (_req, res) => {
  res.json({ status: "ok", service: "vibefusion" });
});

app.use("/api/fusion", fusionRoutes);

app.use((err, _req, res, _next) => {
  console.error("[VibeFusion Unhandled Error]:", err);
  if (!res.headersSent) {
    res.status(500).json({ error: "Internal VibeFusion service error" });
  }
});

async function start() {
  try {
    await connectDb();
    app.listen(PORT, () => {
      console.log(`[VibeFusion] Service running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("[VibeFusion] Failed to start:", error.message);
    process.exit(1);
  }
}

start();