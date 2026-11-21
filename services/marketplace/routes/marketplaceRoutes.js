import express from "express";
import { verifyToken } from "../authMiddleware/verifyToken.js";
import {
  getAllListings,
  getSingleListing,
  createListing,
  deleteListing,
} from "../controllers/listingController.js";
import {
  checkoutListing,
  verifyStripePurchase,
  getMyPurchases,
} from "../controllers/orderController.js";

const router = express.Router();

// Public routes (anyone can browse marketplace)
router.get("/listings", getAllListings);
router.get("/listings/:id", getSingleListing);

// Protected routes (authenticated buyers & sellers)
router.post("/listings", verifyToken, createListing);
router.delete("/listings/:id", verifyToken, deleteListing);

router.post("/orders/checkout", verifyToken, checkoutListing);
router.post("/orders/verify-stripe", verifyToken, verifyStripePurchase);
router.get("/orders/my-purchases", verifyToken, getMyPurchases);

export default router;