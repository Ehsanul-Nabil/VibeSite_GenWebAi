import { Router } from "express";
import protect from "../middleware/auth.middleware.js";
import { createRateLimiter } from "../middleware/rateLimit.middleware.js";
import {
  handleGetModels,
  handleChat,
  handleCompare,
  handleConsensus,
  handleListConversations,
  handleCreateConversation,
  handleGetConversation,
  handleRenameConversation,
  handleDeleteConversation,
} from "../controllers/fusion.controller.js";

const router = Router();

const standardLimiter = createRateLimiter({
  windowMs: 60_000,
  maxRequests: 60,
  keyPrefix: "fusion-std",
});

const generationLimiter = createRateLimiter({
  windowMs: 60_000,
  maxRequests: 20,
  keyPrefix: "fusion-gen",
});

router.use(protect);

router.get("/models", standardLimiter, handleGetModels);
router.post("/chat", generationLimiter, handleChat);
router.post("/compare", generationLimiter, handleCompare);
router.post("/consensus", generationLimiter, handleConsensus);

router.get("/conversations", standardLimiter, handleListConversations);
router.post("/conversations", standardLimiter, handleCreateConversation);
router.get("/conversations/:id", standardLimiter, handleGetConversation);
router.patch("/conversations/:id", standardLimiter, handleRenameConversation);
router.delete("/conversations/:id", standardLimiter, handleDeleteConversation);

export default router;