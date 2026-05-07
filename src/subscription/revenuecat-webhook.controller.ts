/**
 * RevenueCat Webhook Handler
 * Processes webhook events from RevenueCat for subscription lifecycle events
 */

import { Request, Response } from "express";
import crypto from "crypto";
import ApiResponse from "../utility/api-response.js";
import asyncHandler from "../utility/async-handler.js";
import { RevenueCatService } from "./revenuecat.service.js";
import { SubscriptionService } from "./subscription.service.js";

export class RevenueCatWebhookController {
  /**
   * Verify RevenueCat webhook signature
   * RevenueCat signs webhooks with a signature header for security
   */
  private static verifySignature(
    body: string,
    signature: string | undefined,
  ): boolean {
    if (!signature) return false;

    const secret = process.env.REVENUECAT_WEBHOOK_SECRET || "";
    if (!secret) {
      console.warn("REVENUECAT_WEBHOOK_SECRET not set - skipping signature verification");
      return true; // Allow in development if secret not set
    }

    const hash = crypto.createHmac("sha256", secret).update(body).digest("hex");
    return hash === signature;
  }

  /**
   * Handle RevenueCat webhook events
   * POST /webhook/revenuecat
   */
  static handleWebhook = asyncHandler(
    async (req: Request, res: Response) => {
      const signature = req.headers["x-revenuecat-signature"] as string;
      const body = JSON.stringify(req.body);

      // Verify signature
      if (!this.verifySignature(body, signature)) {
        return res
          .status(401)
          .json(new ApiResponse(401, null, "Invalid signature"));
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
