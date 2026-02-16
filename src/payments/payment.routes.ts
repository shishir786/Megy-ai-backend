import express from "express";
import { verifyJWT } from "../middlewares/auth.middleware.js";
import { PaymentController } from "./payment.controller.js";

const router = express.Router();

// Protected routes - require authentication
router.post(
  "/create-subscription-session",
  verifyJWT,
  PaymentController.createSubscriptionSession,
);

router.post(
  "/create-energy-card-session",
  verifyJWT,
  PaymentController.createEnergyCardSession,
);

// Public routes
router.get("/energy-card/remaining", PaymentController.getRemainingEnergyCards);

export default router;
