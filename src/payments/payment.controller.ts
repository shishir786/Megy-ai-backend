import { Request, Response } from "express";
import ApiResponse from "../utility/api-response.js";
import asyncHandler from "../utility/async-handler.js";
import { PaymentService } from "./payment.service.js";
import { StripeService } from "./stripe.service.js";

export class PaymentController {
  /**
   * Create subscription checkout session
   * POST /payments/create-subscription-session
   */
  static createSubscriptionSession = asyncHandler(
    async (req: Request, res: Response) => {
      const userId = req.user?._id?.toString();
      const { priceId, successUrl, cancelUrl } = req.body;

      if (!userId) {
        return res.status(401).json(new ApiResponse(401, null, "Unauthorized"));
      }

      if (!priceId || !successUrl || !cancelUrl) {
        return res
          .status(400)
          .json(
            new ApiResponse(
              400,
              null,
              "priceId, successUrl, and cancelUrl are required",
            ),
          );
      }

      const session = await PaymentService.createSubscriptionSession(
        userId,
        priceId,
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
      const { successUrl, cancelUrl, referralCode } = req.body;

      if (!userId) {
        return res.status(401).json(new ApiResponse(401, null, "Unauthorized"));
      }

      if (!successUrl || !cancelUrl) {
        return res
          .status(400)
          .json(
            new ApiResponse(400, null, "successUrl and cancelUrl are required"),
          );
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
   * Handle Stripe webhooks
   * POST /webhooks/stripe
   */
  static handleWebhook = asyncHandler(async (req: Request, res: Response) => {
    const signature = req.headers["stripe-signature"] as string;

    if (!signature) {
      return res
        .status(400)
        .json(new ApiResponse(400, null, "Missing stripe-signature header"));
    }

    // Verify and construct event
    const event = StripeService.constructWebhookEvent(req.body, signature);

    // Process the event
    await PaymentService.handleWebhookEvent(event);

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
