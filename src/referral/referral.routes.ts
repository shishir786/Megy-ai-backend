import express from "express";
import { verifyJWT } from "../middlewares/auth.middleware.js";
import { PaymentController } from "../payments/payment.controller.js";

const router = express.Router();

// Get user's referral statistics
router.get("/me", verifyJWT, PaymentController.getReferralStats);

export default router;
