import { Router } from "express";
import {
  getMarketplaceListings,
  getMarketplaceListingBySlug,
} from "../controllers/catalogController.js";

const router = Router();

router.get("/listings", getMarketplaceListings);
router.get("/listings/:slug", getMarketplaceListingBySlug);

export default router;