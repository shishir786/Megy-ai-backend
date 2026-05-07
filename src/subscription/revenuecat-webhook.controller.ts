/**
 * RevenueCat Webhook Handler
 * Processes webhook events from RevenueCat for subscription lifecycle events
 */

import { Request, Response } from "express";
import ApiResponse from "../utility/api-response.js";
import asyncHandler from "../utility/async-handler.js";
import { RevenueCatService } from "./revenuecat.service.js";
import { SubscriptionService } from "./subscription.service.js";

export class RevenueCatWebhookController {
  /**
   * Verify RevenueCat webhook authorization header.
   * Configure this value in RevenueCat dashboard webhook integration.
   */
  private static verifyAuthorization(
    authorization: string | undefined,
  ): boolean {
    const expected = process.env.REVENUECAT_WEBHOOK_AUTH?.trim() || "";

    if (!expected) {
      console.warn(
        "REVENUECAT_WEBHOOK_AUTH not set - skipping webhook auth verification",
      );
      return true; // Allow in development if auth is not configured
    }

    return authorization === expected;
  }

  /**
   * Handle RevenueCat webhook events
   * POST /webhook/revenuecat
   */
  static handleWebhook = asyncHandler(
    async (req: Request, res: Response) => {
      const authorization = req.headers.authorization;

      // Verify authorization header configured in RevenueCat webhook settings
      if (!this.verifyAuthorization(authorization)) {
        return res
          .status(401)
          .json(new ApiResponse(401, null, "Invalid webhook authorization"));
      }

      const event = req.body.event;

      if (!event) {
        return res
          .status(400)
          .json(new ApiResponse(400, null, "Missing event data"));
      }

      const subscriber = req.body.subscriber;
      if (!subscriber) {
        return res
          .status(400)
          .json(new ApiResponse(400, null, "Missing subscriber data"));
      }

      const appUserId =
        subscriber.original_app_user_id || subscriber.app_user_id;

      try {
        switch (event.type) {
          case "INITIAL_PURCHASE":
            // New subscription purchased
            await this.handleInitialPurchase(appUserId);
            break;

          case "RENEWAL":
            // Subscription renewed
            await this.handleRenewal(appUserId);
            break;

          case "EXPIRATION":
            // Subscription expired
            await this.handleExpiration(appUserId);
            break;

          case "CANCELLATION":
            // User cancelled subscription
            await this.handleCancellation(appUserId);
            break;

          case "UNCANCELLATION":
            // User re-enabled cancelled subscription
            await this.handleUncancellation(appUserId);
            break;

          case "BILLING_ISSUE":
            // Payment failed
            await this.handleBillingIssue(appUserId);
            break;

          default:
            console.log(`Unknown RevenueCat event: ${event.type}`);
        }

        return res
          .status(200)
          .json(new ApiResponse(200, null, "Event processed"));
      } catch (error) {
        console.error("Error processing RevenueCat webhook:", error);
        return res
          .status(500)
          .json(new ApiResponse(500, null, "Error processing event"));
      }
    },
  );

  /**
   * Handle initial subscription purchase
   */
  private static async handleInitialPurchase(
    appUserId: string,
  ) {
    // Find the user by appUserId and update their subscription
    const userData = await SubscriptionService.getUserByRevenueCatId(appUserId);

    if (!userData) {
      console.warn(`User not found for RevenueCat ID: ${appUserId}`);
      return;
    }

    // Get latest subscription details from RevenueCat
    const activeSubscriptions =
      await RevenueCatService.getActiveSubscriptions(appUserId);

    if (activeSubscriptions.length > 0) {
      const latestSub = activeSubscriptions[0];

      // Create transaction record
      await SubscriptionService.createRevenueCatTransaction(userData._id.toString(), {
        appUserId,
        platform: latestSub.isSandbox ? "sandbox" : "production",
        productId: latestSub.productIdentifier,
        transactionId: latestSub.originalTransactionId,
        purchaseDate: new Date(latestSub.purchaseDate),
        expiryDate: new Date(latestSub.expiresDate),
        autoRenewing: latestSub.isActive,
        eventType: "INITIAL_PURCHASE",
      });

      // Update user subscription status
      await SubscriptionService.activateSubscription(userData._id.toString());
    }
  }

  /**
   * Handle subscription renewal
   */
  private static async handleRenewal(appUserId: string) {
    const userData = await SubscriptionService.getUserByRevenueCatId(appUserId);

    if (!userData) {
      console.warn(`User not found for RevenueCat ID: ${appUserId}`);
      return;
    }

    const activeSubscriptions =
      await RevenueCatService.getActiveSubscriptions(appUserId);

    if (activeSubscriptions.length > 0) {
      const latestSub = activeSubscriptions[0];

      // Update transaction with new expiry
      await SubscriptionService.createRevenueCatTransaction(userData._id.toString(), {
        appUserId,
        platform: latestSub.isSandbox ? "sandbox" : "production",
        productId: latestSub.productIdentifier,
        transactionId: latestSub.originalTransactionId,
        purchaseDate: new Date(latestSub.purchaseDate),
        expiryDate: new Date(latestSub.expiresDate),
        autoRenewing: latestSub.isActive,
        eventType: "RENEWAL",
      });

      // Ensure user is marked as premium
      await SubscriptionService.activateSubscription(userData._id.toString());
    }
  }

  /**
   * Handle subscription expiration
   */
  private static async handleExpiration(appUserId: string) {
    const userData = await SubscriptionService.getUserByRevenueCatId(appUserId);

    if (!userData) {
      console.warn(`User not found for RevenueCat ID: ${appUserId}`);
      return;
    }

    // Update user subscription status
    await SubscriptionService.deactivateSubscription(userData._id.toString());
  }

  /**
   * Handle subscription cancellation
   */
  private static async handleCancellation(appUserId: string) {
    const userData = await SubscriptionService.getUserByRevenueCatId(appUserId);

    if (!userData) {
      console.warn(`User not found for RevenueCat ID: ${appUserId}`);
      return;
    }

    // Update subscription status to cancelled
    await SubscriptionService.cancelSubscription(userData._id.toString());
  }

  /**
   * Handle subscription uncancellation (re-enable)
   */
  private static async handleUncancellation(
    appUserId: string,
  ) {
    const userData = await SubscriptionService.getUserByRevenueCatId(appUserId);

    if (!userData) {
      console.warn(`User not found for RevenueCat ID: ${appUserId}`);
      return;
    }

    const activeSubscriptions =
      await RevenueCatService.getActiveSubscriptions(appUserId);

    if (activeSubscriptions.length > 0) {
      // Re-activate subscription
      await SubscriptionService.activateSubscription(userData._id.toString());
    }
  }

  /**
   * Handle billing issue (payment failed)
   */
  private static async handleBillingIssue(appUserId: string) {
    const userData = await SubscriptionService.getUserByRevenueCatId(appUserId);

    if (!userData) {
      console.warn(`User not found for RevenueCat ID: ${appUserId}`);
      return;
    }

    // Could send notification to user about payment failure
    console.warn(
      `Billing issue for user ${userData._id} (RevenueCat ID: ${appUserId})`,
    );
  }
}
