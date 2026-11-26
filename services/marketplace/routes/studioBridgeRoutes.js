import { Router } from "express";
import { authMiddleware } from "../authMiddleware/authMiddleware.js";
import {
  getAuthorizedSourceDownload,
  openProjectInStudio,
} from "../controllers/studioBridgeController.js";

const router = Router();

router.get("/downloads/:id", authMiddleware, getAuthorizedSourceDownload);
router.post("/studio/import/:id", authMiddleware, openProjectInStudio);

export default router;