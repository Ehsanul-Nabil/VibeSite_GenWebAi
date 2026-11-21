import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import cookieParser from "cookie-parser";
import connectDB from "./config/db.js";
import marketplaceRoutes from "./routes/marketplaceRoutes.js";

dotenv.config();
connectDB();

const app = express();
const PORT = process.env.PORT || 4004;

app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    credentials: true,
  })
);
app.use(express.json({ limit: "15mb" })); // Allows full React project snapshots
app.use(cookieParser());

app.get("/health", (req, res) => {
  res.json({ service: "marketplace", status: "running", port: PORT });
});

app.use("/api/marketplace", marketplaceRoutes);

app.listen(PORT, () => {
  console.log(`[Marketplace Service] Running on http://localhost:${PORT}`);
});