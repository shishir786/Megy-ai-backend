import express, { Router } from "express";
import { verifyAdminJWT } from "../middlewares/admin-auth.middleware.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";
import { PaymentController } from "./payment.controller.js";

const router: Router = express.Router();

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

// Admin routes
router.get(
  "/admin/energy-card/sales",
  verifyAdminJWT,
  PaymentController.getEnergyCardSales,
);

router.get(
  "/admin/earnings",
  verifyAdminJWT,
  PaymentController.getEarnings,
);

router.get(
  "/admin/earnings/yearly",
  verifyAdminJWT,
  PaymentController.getYearlyEarnings,
);

router.get(
  "/admin/transactions",
  verifyAdminJWT,
  PaymentController.getTransactions,
);

export default router;
