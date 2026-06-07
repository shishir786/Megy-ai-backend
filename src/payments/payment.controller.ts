import { Request, Response } from "express";
import ApiResponse from "../utility/api-response.js";
import asyncHandler from "../utility/async-handler.js";
import { PaymentService } from "./payment.service.js";
import { StripeService } from "./stripe.service.js";

export class PaymentController {
  private static getRedirectUrls() {
    const successUrl =
      process.env.PAYMENT_SUCCESS_URL_MOBILE || process.env.PAYMENT_SUCCESS_URL;
    const cancelUrl =
      process.env.PAYMENT_CANCEL_URL_MOBILE || process.env.PAYMENT_CANCEL_URL;

    return { successUrl, cancelUrl };
  }

  /**
   * Create subscription checkout session
   * POST /payments/create-subscription-session
   */
  static createSubscriptionSession = asyncHandler(
    async (req: Request, res: Response) => {
      const userId = req.user?._id?.toString();
      const { planId } = req.body || {};
      console.log(
        "[PAYMENT] Subscription session request from userId:",
        userId,
        "planId:",
        planId || "none",
      );

      if (!userId) {
        return res.status(401).json(new ApiResponse(401, null, "Unauthorized"));
      }

      if (!planId || typeof planId !== "string") {
        return res
          .status(400)
          .json(new ApiResponse(400, null, "planId is required"));
      }

      const { successUrl, cancelUrl } = this.getRedirectUrls();

      if (!successUrl || !cancelUrl) {
        return res
          .status(500)
          .json(new ApiResponse(500, null, "Payment URLs not configured"));
      }

      const session = await PaymentService.createSubscriptionSession(
        userId,
        planId,
        successUrl,
        cancelUrl,
      );

      return res
        .status(200)
        .json(
          new ApiResponse(
            200,
            { sessionId: session.id, url: session.url },
            "Subscription checkout session created successfully",
          ),
        );
    },
  );

  /**
   * Create energy card checkout session
   * POST /payments/create-energy-card-session
   */
  static createEnergyCardSession = asyncHandler(
    async (req: Request, res: Response) => {
      const userId = req.user?._id?.toString();
      const { referralCode } = req.body || {};
      console.log(
        "[PAYMENT] Energy card session request from userId:",
        userId,
        "referralCode:",
        referralCode || "none",
      );

      if (!userId) {
        return res.status(401).json(new ApiResponse(401, null, "Unauthorized"));
      }

      const { successUrl, cancelUrl } = this.getRedirectUrls();

      if (!successUrl || !cancelUrl) {
        return res
          .status(500)
          .json(new ApiResponse(500, null, "Payment URLs not configured"));
      }

      const session = await PaymentService.createEnergyCardSession(
        userId,
        successUrl,
        cancelUrl,
        referralCode,
      );

      return res
        .status(200)
        .json(
          new ApiResponse(
            200,
            { sessionId: session.id, url: session.url },
            "Energy Card checkout session created successfully",
          ),
        );
    },
  );

  /**
   * Get remaining energy cards
   * GET /energy-card/remaining
   */
  static getRemainingEnergyCards = asyncHandler(
    async (_req: Request, res: Response) => {
      const remaining = await PaymentService.getRemainingEnergyCards();

      return res
        .status(200)
        .json(
          new ApiResponse(
            200,
            remaining,
            "Remaining energy cards retrieved successfully",
          ),
        );
    },
  );

  /**
   * Get energy card sales statistics (Admin only)
   * GET /admin/energy-card/sales
   */
  static getEnergyCardSales = asyncHandler(
    async (_req: Request, res: Response) => {
      const stats = await PaymentService.getRemainingEnergyCards();

      return res
        .status(200)
        .json(
          new ApiResponse(
            200,
            stats,
            "Energy card sales statistics retrieved successfully",
          ),
        );
    },
  );

  /**
   * Get overall Stripe earnings and balance (Admin only)
   * GET /admin/earnings
   */
  static getEarnings = asyncHandler(
    async (_req: Request, res: Response) => {
      const earnings = await PaymentService.getLocalEarnings();

      return res
        .status(200)
        .json(
          new ApiResponse(
            200,
            earnings,
            "Local earnings calculated successfully",
          ),
        );
    },
  );

  /**
   * Get yearly earnings per month (Admin only)
   * GET /admin/earnings/yearly
   */
  static getYearlyEarnings = asyncHandler(
    async (req: Request, res: Response) => {
      const yearStr = req.query.year as string;
      const year = yearStr ? parseInt(yearStr) : new Date().getFullYear();

      const earnings = await PaymentService.getYearlyEarnings(year);

      return res
        .status(200)
        .json(
          new ApiResponse(
            200,
            earnings,
            `Yearly earnings for ${year} calculated successfully`,
          ),
        );
    },
  );

  /**
   * Get recent Stripe transactions (Admin only)
   * GET /admin/transactions
   */
  static getTransactions = asyncHandler(
    async (req: Request, res: Response) => {
      const limit = parseInt((req.query.limit as string) || "10");
      const page = parseInt((req.query.page as string) || "1");
      const transactions = await PaymentService.getLocalStripeTransactions(limit, page);

      return res
        .status(200)
        .json(
          new ApiResponse(
            200,
            transactions,
            "Local Stripe transactions retrieved successfully",
          ),
        );
    },
  );

  /**
   * Handle Stripe webhooks
   * POST /webhooks/stripe
   */
  static handleWebhook = asyncHandler(async (req: Request, res: Response) => {
    console.log("\n[WEBHOOK ENDPOINT] 📨 Webhook request received from Stripe");
    const signature = req.headers["stripe-signature"] as string;

    if (!signature) {
      console.error("[WEBHOOK ENDPOINT] ❌ Missing stripe-signature header");
      return res
        .status(400)
        .json(new ApiResponse(400, null, "Missing stripe-signature header"));
    }

    console.log("[WEBHOOK ENDPOINT] Verifying webhook signature...");
    // Verify and construct event
    const event = StripeService.constructWebhookEvent(req.body, signature);
    console.log("[WEBHOOK ENDPOINT] ✅ Signature verified");

    // Process the event
    await PaymentService.handleWebhookEvent(event);

    console.log("[WEBHOOK ENDPOINT] ✅ Webhook processed successfully\n");
    return res
      .status(200)
      .json(new ApiResponse(200, null, "Webhook processed successfully"));
  });

  /**
   * Get user's referral statistics
   * GET /referral/me
   */
  static getReferralStats = asyncHandler(
    async (req: Request, res: Response) => {
      const userId = req.user?._id?.toString();

      if (!userId) {
        return res.status(401).json(new ApiResponse(401, null, "Unauthorized"));
      }

      const stats = await PaymentService.getReferralStats(userId);

      return res
        .status(200)
        .json(
          new ApiResponse(
            200,
            stats,
            "Referral statistics retrieved successfully",
          ),
        );
    },
  );
}
