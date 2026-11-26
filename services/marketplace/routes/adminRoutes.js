import { Router } from "express";
import { authMiddleware } from "../authMiddleware/authMiddleware.js";
import { requireRole } from "../authMiddleware/requireRole.js";
import {
  getModerationListings,
  moderateListing,
} from "../controllers/adminController.js";

const router = Router();

router.get("/admin/listings", authMiddleware, requireRole("admin"), getModerationListings);
router.post(
  "/admin/listings/:listingId/moderate",
  authMiddleware,
  requireRole("admin"),
  moderateListing
);

export default router;