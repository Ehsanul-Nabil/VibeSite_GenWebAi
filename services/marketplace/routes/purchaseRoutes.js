import { Router } from "express";
import { authMiddleware } from "../authMiddleware/authMiddleware.js";
import {
  checkoutListing,
  confirmPaymentOrder,
  getMyPurchases,
  upsertListingReview,
} from "../controllers/purchaseController.js";

const router = Router();

router.post("/listings/:listingId/checkout", authMiddleware, checkoutListing);
router.post("/payments/confirm", authMiddleware, confirmPaymentOrder);
router.get("/purchases", authMiddleware, getMyPurchases);
router.post("/listings/:listingId/reviews", authMiddleware, upsertListingReview);

export default router;