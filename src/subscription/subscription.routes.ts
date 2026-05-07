import express, { Router } from "express";
import { verifyAdminJWT } from "../middlewares/admin-auth.middleware.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";
import { SubscriptionController } from "./subscription.controller.js";

const router: Router = express.Router();

// Public route to get pricing
router.get("/pricing", SubscriptionController.getPricing);

// Admin route - change subscription price
router.put(
  "/subscription-price",
  verifyAdminJWT,
  SubscriptionController.updateSubscriptionPrice,
);

// ==================== RevenueCat Routes ====================

router.post(
  "/link-revenuecat-id",
  verifyJWT,
  SubscriptionController.linkRevenueCatId,
);

router.get(
  "/revenuecat-status",
  verifyJWT,
  SubscriptionController.getRevenueCatStatus,
);

router.get(
  "/revenuecat-entitlements",
  verifyJWT,
  SubscriptionController.getRevenueCatEntitlements,
);

// Webhook for RevenueCat events (no auth required)
router.post(
  "/webhook/revenuecat",
  SubscriptionController.revenueCatWebhook,
);

export default router;

