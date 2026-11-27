// import { Router } from "express";
// import {
//   getMarketplaceListings,
//   getMarketplaceListingBySlug,
// } from "../controllers/catalogController.js";

// const router = Router();

// router.get("/listings", getMarketplaceListings);
// router.get("/listings/:slug", getMarketplaceListingBySlug);

// export default router;


import { Router } from "express";
import { optionalAuth } from "../authMiddleware/optionalAuth.js";
import {
  getMarketplaceListings,
  getMarketplaceListingBySlug,
} from "../controllers/catalogController.js";

const router = Router();

router.get("/listings", getMarketplaceListings);
router.get("/listings/:slug", optionalAuth, getMarketplaceListingBySlug);

export default router;