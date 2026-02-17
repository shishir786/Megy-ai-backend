import express, { Router } from "express";
import { verifyAdminJWT } from "../middlewares/admin-auth.middleware.js";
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

export default router;
