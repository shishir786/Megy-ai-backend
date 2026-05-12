import { Request, Response } from "express";
import ApiResponse from "../utility/api-response.js";
import asyncHandler from "../utility/async-handler.js";
import { WishlistService } from "./wishlist.service.js";
import EmailService from "../utility/email-service.js";

export class WishlistController {
  /**
   * Add email to wishlist (Public)
   * POST /wishlist/join
   */
  static joinWishlist = asyncHandler(async (req: Request, res: Response) => {
    const { email } = req.body || {};

    if (!email || typeof email !== "string") {
      return res
        .status(400)
        .json(new ApiResponse(400, null, "Email is required"));
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res
        .status(400)
        .json(new ApiResponse(400, null, "Invalid email format"));
    }

    const entry = await WishlistService.addToWishlist(email.toLowerCase());

    // Send welcome email
    try {
      await EmailService.sendWishlistWelcomeEmail(email.toLowerCase());
    } catch (error) {
      console.error("[WISHLIST] Error sending welcome email:", error);
      // Don't fail the request if email sending fails, user is still added to wishlist
    }

    return res
      .status(201)
      .json(
        new ApiResponse(
          201,
          entry,
          "Successfully joined the Energy Card wishlist!",
        ),
      );
  });

  /**
   * Get all wishlist entries (Admin only)
   * GET /admin/wishlist
   */
  static getAllWishlist = asyncHandler(async (req: Request, res: Response) => {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;

    const result = await WishlistService.getAllWishlist(page, limit);

    return res
      .status(200)
      .json(
        new ApiResponse(200, result, "Wishlist entries retrieved successfully"),
      );
  });

  /**
   * Get wishlist statistics (Admin only)
   * GET /admin/wishlist/stats
   */
  static getWishlistStats = asyncHandler(
    async (_req: Request, res: Response) => {
      const stats = await WishlistService.getWishlistStats();

      return res
        .status(200)
        .json(
          new ApiResponse(
            200,
            stats,
            "Wishlist statistics retrieved successfully",
          ),
        );
    },
  );
}
