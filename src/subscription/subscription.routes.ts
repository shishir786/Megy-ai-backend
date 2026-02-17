import express, { Router } from "express";
import { SubscriptionController } from "./subscription.controller.js";

const router: Router = express.Router();

// Public route to get pricing
router.get("/pricing", SubscriptionController.getPricing);

export default router;
