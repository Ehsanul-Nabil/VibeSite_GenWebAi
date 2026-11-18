import express from "express";
import paymentController from "../controllers/paymentController.js";
import { authMiddleware } from "../authMiddleware/authMiddleware.js";

const router = express.Router();

// Authenticated user initiates a payment
router.post("/initiate",authMiddleware,paymentController.initiatePayment);

// SSLCommerz callbacks
router.post("/success", paymentController.paymentSuccess);
router.post("/fail", paymentController.paymentFail);
router.post("/cancel", paymentController.paymentCancel);

export default router;


// import express from "express";
// import paymentController from "../controllers/paymentController.js";
// import { authMiddleware } from "../authMiddleware/authMiddleware.js";

// const router = express.Router();

// // Authenticated user initiates a payment
// router.post("/initiate", authMiddleware, paymentController.initiatePayment);

// // SSLCommerz & Fallback callbacks (supports both POST and GET)
// // router.all("/success", paymentController.paymentSuccess);
// // router.all("/fail", paymentController.paymentFail);
// // router.all("/cancel", paymentController.paymentCancel);
// router.route("/success").get(paymentController.paymentSuccess).post(paymentController.paymentSuccess);
// router.route("/fail").get(paymentController.paymentFail).post(paymentController.paymentFail);
// router.route("/cancel").get(paymentController.paymentCancel).post(paymentController.paymentCancel);

// export default router;