import { Router } from "express";
import {
  chatWithMarketplaceRag,
  resumeMarketplaceRag,
} from "../controllers/ragController.js";

const router = Router();

router.post("/chat", chatWithMarketplaceRag);
router.post("/resume", resumeMarketplaceRag);

export default router;