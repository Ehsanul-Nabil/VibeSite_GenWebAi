import { Router } from "express";
import { chatWithMarketplaceRag } from "../controllers/ragController.js";

const router = Router();

router.post("/chat", chatWithMarketplaceRag);

export default router;