import { Request, Response } from "express";
import ApiResponse from "../utility/api-response.js";
import asyncHandler from "../utility/async-handler.js";
import { SubscriptionService } from "./subscription.service.js";

export class SubscriptionController {
  /**
   * Get all pricing (Admin only)
   * GET /admin/subscription/pricing
   */
  static getAllPricing = asyncHandler(
    async (_req: Request, res: Response) => {
      const pricing = await SubscriptionService.getAllPricing();

      return res
        .status(200)
        .json(new ApiResponse(200, pricing, "Pricing retrieved successfully"));
    },
  );

  /**
   * Update subscription price (Admin only)
   * PUT /admin/subscription/subscription-price
   */
  static updateSubscriptionPrice = asyncHandler(
    async (req: Request, res: Response) => {
      const adminId = req.user?._id?.toString();
      const { priceInEuros } = req.body;

      if (!adminId) {
        return res
          .status(401)
          .json(new ApiResponse(401, null, "Unauthorized"));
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

      return res
        .status(200)
        .json(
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
   * Update energy card price (Admin only)
   * PUT /admin/subscription/energy-card-price
   */
  static updateEnergyCardPrice = asyncHandler(
    async (req: Request, res: Response) => {
      const adminId = req.user?._id?.toString();
      const { priceInEuros } = req.body;

      if (!adminId) {
        return res
          .status(401)
          .json(new ApiResponse(401, null, "Unauthorized"));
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

      await SubscriptionService.updateEnergyCardPrice(priceInCents, adminId);

      return res
        .status(200)
        .json(
          new ApiResponse(
            200,
            {
              priceInEuros,
              priceInCents,
            },
            "Energy card price updated successfully",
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
}
