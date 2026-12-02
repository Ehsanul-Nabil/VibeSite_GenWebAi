import express from "express";
import dotenv from "dotenv";
dotenv.config();

import cors from "cors";
import cookieParser from "cookie-parser";
import connectDb from "./config/db.js";
import { connect as connectRabbitMQ } from "./config/rabbitmq.js";
import agentRouter from "./routes/agent.routes.js";
import chatRouter from "./routes/chat.routes.js";
import integrationRouter from "./routes/integration.routes.js";
import ragRoutes from "./routes/rag.routes.js";

const app = express();
const port = process.env.PORT || 8000;

app.use(express.json());
app.use(
  cors({
    origin: process.env.FRONTEND_URL,
    credentials: true,
  })
);
app.use(cookieParser());

app.get("/health", (_req, res) => {
  res.status(200).json({ ok: true, service: "agentAi" });
});

app.use("/api/agent", agentRouter);
app.use("/api/chat", chatRouter);
app.use("/api/integrations", integrationRouter);
app.use("/api/rag", ragRoutes);


app.listen(port, async () => {
  await connectDb();
  await connectRabbitMQ();
  console.log("agentAi server started at", port);
});