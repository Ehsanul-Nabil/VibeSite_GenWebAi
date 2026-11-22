import express from "express";

import protect from "../middleware/protect.js";
import {
  agentChat,
  approveTool,
  chat,
  deleteChatSession,
  getChatHistory,
  getChatSession,
} from "../controllers/chat.controller.js";

const chatRouter = express.Router();

chatRouter.post("/", protect, chat);
chatRouter.post("/agent", protect, agentChat);
chatRouter.post("/agent/resume", protect, approveTool);
chatRouter.get("/history", protect, getChatHistory);
chatRouter.get("/session/:threadId", protect, getChatSession);
chatRouter.delete("/session/:threadId", protect, deleteChatSession);

export default chatRouter;