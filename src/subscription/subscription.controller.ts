import { Request, Response } from "express";
import ApiResponse from "../utility/api-response.js";
import asyncHandler from "../utility/async-handler.js";
import { SubscriptionService } from "./subscription.service.js";
import { RevenueCatWebhookController } from "./revenuecat-webhook.controller.js";

export class SubscriptionController {
  /**
   * Get all pricing (Admin only)
   * GET /admin/subscription/pricing
   */
  static getAllPricing = asyncHandler(async (_req: Request, res: Response) => {
    const pricing = await SubscriptionService.getAllPricing();

    return res
      .status(200)
      .json(new ApiResponse(200, pricing, "Pricing retrieved successfully"));
  });

  /**
   * Update subscription price (Admin only)
   * PUT /admin/subscription/subscription-price
   */
  static updateSubscriptionPrice = asyncHandler(
    async (req: Request, res: Response) => {
      const adminId = req.user?._id?.toString();
      const { priceInEuros } = req.body || {};

      if (!adminId) {
        return res.status(401).json(new ApiResponse(401, null, "Unauthorized"));
      }

      if (!priceInEuros || typeof priceInEuros !== "number") {
        return res
          .status(400)
          .json(
            new ApiResponse(
              400,
              null,
              "priceInEuros is required and must be a number",
            ),
          );
      }

      const priceInCents = Math.round(priceInEuros * 100);

      await SubscriptionService.updateSubscriptionPrice(priceInCents, adminId);

      return res.status(200).json(
        new ApiResponse(
          200,
          {
            priceInEuros,
            priceInCents,
          },
          "Subscription price updated successfully",
        ),
      );
    },
  );

  /**
   * Get current pricing (Public)
   * GET /subscription/pricing
   */
  static getPricing = asyncHandler(async (_req: Request, res: Response) => {
    const pricing = await SubscriptionService.getAllPricing();

    return res
      .status(200)
      .json(new ApiResponse(200, pricing, "Pricing retrieved successfully"));
  });

  // ==================== RevenueCat Endpoints ====================

  /**
   * Link RevenueCat customer ID to user
   * POST /subscription/link-revenuecat-id
   */
  static linkRevenueCatId = asyncHandler(
    async (req: Request, res: Response) => {
      const userId = req.user?._id?.toString();
      const { revenueCatId } = req.body || {};

      if (!userId) {
        return res.status(401).json(new ApiResponse(401, null, "Unauthorized"));
      }

      if (!revenueCatId) {
        return res
          .status(400)
          .json(new ApiResponse(400, null, "revenueCatId is required"));
      }

      const user = await SubscriptionService.linkRevenueCatId(
        userId,
        revenueCatId,
      );

      return res
        .status(200)
        .json(
          new ApiResponse(
            200,
            { revenueCatId: (user as any).revenueCatId },
            "RevenueCat ID linked successfully",
          ),
        );
    },
  );

  /**
   * Get subscription status from RevenueCat
   * GET /subscription/revenuecat-status
   */
  static getRevenueCatStatus = asyncHandler(
    async (req: Request, res: Response) => {
      const userId = req.user?._id?.toString();
      const { revenueCatId } = req.query;

      if (!userId) {
        return res.status(401).json(new ApiResponse(401, null, "Unauthorized"));
      }

      if (!revenueCatId) {
        return res
          .status(400)
          .json(
            new ApiResponse(
              400,
              null,
              "revenueCatId query parameter is required",
            ),
          );
      }

      const status = await SubscriptionService.checkRevenueCatSubscription(
        revenueCatId as string,
      );

      return res
        .status(200)
        .json(new ApiResponse(200, status, "RevenueCat status retrieved"));
    },
  );

  /**
   * Get entitlements from RevenueCat
   * GET /subscription/revenuecat-entitlements
   */
  static getRevenueCatEntitlements = asyncHandler(
    async (req: Request, res: Response) => {
      const userId = req.user?._id?.toString();
      const { revenueCatId } = req.query;

      if (!userId) {
        return res.status(401).json(new ApiResponse(401, null, "Unauthorized"));
      }

      if (!revenueCatId) {
        return res
          .status(400)
          .json(
            new ApiResponse(
              400,
              null,
              "revenueCatId query parameter is required",
            ),
          );
      }

      const entitlements = await SubscriptionService.getRevenueCatEntitlements(
        revenueCatId as string,
      );

      return res
        .status(200)
        .json(new ApiResponse(200, { entitlements }, "Entitlements retrieved"));
    },
  );

  /**
   * RevenueCat webhook handler
   * POST /subscription/webhook/revenuecat
   */
  static revenueCatWebhook = RevenueCatWebhookController.handleWebhook;
}
