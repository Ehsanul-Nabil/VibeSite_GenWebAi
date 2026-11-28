// import { Router } from "express";
// import { authMiddleware } from "../authMiddleware/authMiddleware.js";
// import { requireRole } from "../authMiddleware/requireRole.js";
// import {
//   getHealth,
//   getCurrentUserContext,
//   getAdminPing,
// } from "../controllers/healthController.js";
// import catalogRoutes from "./catalogRoutes.js";
// import publishRoutes from "./publishRoutes.js";
// import sellerRoutes from "./sellerRoutes.js";
// import adminRoutes from "./adminRoutes.js";
// import purchaseRoutes from "./purchaseRoutes.js";
// import studioBridgeRoutes from "./studioBridgeRoutes.js";

// const router = Router();

// router.get("/health", getHealth);
// router.get("/me", authMiddleware, getCurrentUserContext);
// router.get("/admin/ping", authMiddleware, requireRole("admin"), getAdminPing);

// router.use("/", catalogRoutes);
// router.use("/", publishRoutes);
// router.use("/", sellerRoutes);
// router.use("/", adminRoutes);
// router.use("/", purchaseRoutes);
// router.use("/", studioBridgeRoutes);

// export default router;

import { Router } from "express";
import { authMiddleware } from "../authMiddleware/authMiddleware.js";
import { requireRole } from "../authMiddleware/requireRole.js";
import {
  getHealth,
  getCurrentUserContext,
  getAdminPing,
} from "../controllers/healthController.js";
import catalogRoutes from "./catalogRoutes.js";
import publishRoutes from "./publishRoutes.js";
import sellerRoutes from "./sellerRoutes.js";
import adminRoutes from "./adminRoutes.js";
import purchaseRoutes from "./purchaseRoutes.js";
import studioBridgeRoutes from "./studioBridgeRoutes.js";
import ragRoutes from "./ragRoutes.js";

const router = Router();

router.get("/health", getHealth);
router.get("/me", authMiddleware, getCurrentUserContext);
router.get("/admin/ping", authMiddleware, requireRole("admin"), getAdminPing);

router.use("/", catalogRoutes);
router.use("/", publishRoutes);
router.use("/", sellerRoutes);
router.use("/", adminRoutes);
router.use("/", purchaseRoutes);
router.use("/", studioBridgeRoutes);
router.use("/rag", ragRoutes);

export default router;