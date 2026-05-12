import mongoose from "mongoose";
import Stripe from "stripe";
import { User } from "../users/schema/user.model.js";
import ApiError from "../utility/api-error.js";
import { SubscriptionService } from "../subscription/subscription.service.js";
import { EnergyCard } from "./schema/energy-card.model.js";
import { Referral } from "./schema/referral.model.js";
import { StripeService } from "./stripe.service.js";
import EmailService from "../utility/email-service.js";

export class PaymentService {
  private static readonly MAX_ENERGY_CARDS = 1000;
  private static readonly ENERGY_CARD_PRICE = 400;

  /**
   * Get total sold energy cards count
   */
  static async getSoldEnergyCardsCount(): Promise<number> {
    return await EnergyCard.countDocuments({ status: "paid" });
  }

  /**
   * Check if energy cards are still available
   */
  static async checkEnergyCardAvailability(): Promise<void> {
    const soldCount = await this.getSoldEnergyCardsCount();
    if (soldCount >= this.MAX_ENERGY_CARDS) {
      throw new ApiError(
        400,
        "Energy Card sold out. All 1000 founding member cards have been claimed.",
      );
    }
  }

  /**
   * Get remaining energy cards
   */
  static async getRemainingEnergyCards() {
    const soldCount = await this.getSoldEnergyCardsCount();
    return {
      remaining: this.MAX_ENERGY_CARDS - soldCount,
      total: this.MAX_ENERGY_CARDS,
      sold: soldCount,
    };
  }

  /**
   * Create subscription checkout session
   */
  static async createSubscriptionSession(
    userId: string,
    planId: string,
    successUrl: string,
    cancelUrl: string,
  ) {
    console.log("[SERVICE] Creating subscription session for userId:", userId);
    const user = await User.findById(userId);
    if (!user) {
      throw new ApiError(404, "User not found");
    }

    // Prevent duplicate subscription purchase
    if (user.subscriptionStatus === "active") {
      throw new ApiError(400, "You already have an active subscription");
    }

    const selectedPlan =
      await SubscriptionService.getSubscriptionPlanById(planId);

    if (selectedPlan.type === "once" && user.everSubscribed) {
      throw new ApiError(
        400,
        "This plan is only available for first-time subscribers",
      );
    }

    console.log(
      "[SERVICE] Subscription plan:",
      selectedPlan.name,
      "-",
      selectedPlan.priceCents,
      "cents",
    );

    const session = await StripeService.createSubscriptionCheckoutSession(
      selectedPlan,
      successUrl,
      cancelUrl,
      userId,
    );

    return session;
  }

  /**
   * Create energy card checkout session
   */
  static async createEnergyCardSession(
    userId: string,
    successUrl: string,
    cancelUrl: string,
    referralCode?: string,
  ) {
    console.log("[SERVICE] Creating energy card session for userId:", userId);
    // Check availability first
    await this.checkEnergyCardAvailability();

    const user = await User.findById(userId);
    if (!user) {
      throw new ApiError(404, "User not found");
    }

    // Check if user already has an energy card
    const existingCard = await EnergyCard.findOne({
      userId: userId,
      status: "paid",
    });

    if (existingCard) {
      throw new ApiError(400, "You have already purchased an Energy Card");
    }

    // Validate referral code if provided
    if (referralCode) {
      const referrer = await User.findOne({ referralCode: referralCode });

      if (!referrer) {
        throw new ApiError(400, "Invalid referral code");
      }

      // Prevent self-referral
      if (referrer._id.toString() === userId) {
        throw new ApiError(400, "You cannot refer yourself");
      }
    }

    const session = await StripeService.createEnergyCardCheckoutSession(
      successUrl,
      cancelUrl,
      userId,
      referralCode,
    );

    return session;
  }

  /**
   * Handle successful energy card payment
   */
  static async processEnergyCardPayment(
    userId: string,
    paymentIntentId: string,
    referralCode?: string,
  ): Promise<void> {
    console.log("[ENERGY CARD] Starting transaction for userId:", userId);
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      // Double-check availability within transaction
      const soldCount = await EnergyCard.countDocuments({
        status: "paid",
      }).session(session);

      console.log(
        "[ENERGY CARD] Current sold count:",
        soldCount,
        "/ Max:",
        this.MAX_ENERGY_CARDS,
      );

      if (soldCount >= this.MAX_ENERGY_CARDS) {
        throw new ApiError(400, "Energy Card limit reached");
      }

      const user = await User.findById(userId).session(session);
      if (!user) {
        throw new ApiError(404, "User not found");
      }

      // Check for duplicate energy card
      const existingCard = await EnergyCard.findOne({
        userId: userId,
        status: "paid",
      }).session(session);

      if (existingCard) {
        console.log("[ENERGY CARD] ❌ Duplicate card detected for user");
        throw new ApiError(400, "Energy card already exists for this user");
      }

      // Create energy card record
      console.log("[ENERGY CARD] Creating energy card record...");
      // assign certificate number as next sold index (1-based)
      const certificateNumberNumeric = soldCount + 1;

      const energyCard = await EnergyCard.create(
        [
          {
            userId: userId,
            stripePaymentIntentId: paymentIntentId,
            amount: this.ENERGY_CARD_PRICE,
            certificateNumber: certificateNumberNumeric,
            status: "paid",
          },
        ],
        { session },
      );

      // Update user to lifetime member
      console.log("[ENERGY CARD] Setting user as lifetime member...");
      user.isLifetime = true;
      user.isPremiumMember = true;
      await user.save({ session });

      // Process referral if referral code was provided
      if (referralCode) {
        console.log("[ENERGY CARD] Processing referral code:", referralCode);
        const referrer = await User.findOne({
          referralCode: referralCode,
        }).session(session);

        if (referrer && referrer._id.toString() !== userId) {
          console.log("[ENERGY CARD] Referrer found:", referrer.email);
          // Check if referral already exists
          const existingReferral = await Referral.findOne({
            referredUserId: userId,
          }).session(session);

          if (!existingReferral) {
            console.log("[ENERGY CARD] Creating referral record...");
            // Create referral record
            await Referral.create(
              [
                {
                  referrerId: referrer._id,
                  referredUserId: userId,
                  energyCardId: energyCard[0]._id,
                  status: "confirmed",
                },
              ],
              { session },
            );

            // Update referrer statistics
            referrer.successfulReferrals += 1;
            referrer.totalCommissionEarned += 0; // Commission tracking (can be updated later)
            await referrer.save({ session });
            console.log(
              "[ENERGY CARD] Referrer stats updated. Total referrals:",
              referrer.successfulReferrals,
            );

            // Update referred user's referredBy field
            user.referredBy = referrer._id;
            await user.save({ session });
          } else {
            console.log("[ENERGY CARD] ⚠️ Referral already exists, skipping");
          }
        } else {
          console.log("[ENERGY CARD] ⚠️ Invalid referrer or self-referral");
        }
      }

      console.log("[ENERGY CARD] ✅ Committing transaction...");
      await session.commitTransaction();
      console.log("[ENERGY CARD] ✅ Transaction completed successfully");

      // Send confirmation email to user
      console.log("[ENERGY CARD] Sending purchase confirmation email...");
      try {
        console.log("[ENERGY CARD] Email target:", user.email);
        const certStr = certificateNumberNumeric.toString().padStart(4, '0');
        await EmailService.sendEnergyCardPurchaseEmail(
          user.email,
          user.fullname || "User",
          certStr,
        );
        console.log("[ENERGY CARD] ✅ Confirmation email sent successfully");
      } catch (emailError) {
        console.error(
          "[ENERGY CARD] ⚠️ Error sending confirmation email, but payment was processed:",
          emailError,
        );
        // Don't throw here - payment was successful even if email fails
      }
    } catch (error) {
      console.error(
        "[ENERGY CARD] ❌ Error occurred, rolling back transaction:",
        error,
      );
      await session.abortTransaction();
      throw error;
    } finally {
      session.endSession();
    }
  }

  /**
   * Handle subscription activation
   */
  static async activateSubscription(userId: string): Promise<void> {
    console.log("[SUBSCRIPTION] Activating subscription for userId:", userId);
    const user = await User.findById(userId);
    if (!user) {
      console.error("[SUBSCRIPTION] ❌ User not found");
      throw new ApiError(404, "User not found");
    }

    user.subscriptionStatus = "active";
    user.isPremiumMember = true;
    user.everSubscribed = true;
    await user.save();
    console.log("[SUBSCRIPTION] ✅ Subscription activated for:", user.email);
  }

  /**
   * Handle subscription cancellation
   */
  static async cancelSubscription(userId: string): Promise<void> {
    const user = await User.findById(userId);
    if (!user) {
      throw new ApiError(404, "User not found");
    }

    user.subscriptionStatus = "canceled";
    if (!user.isLifetime) {
      user.isPremiumMember = false;
    }
    await user.save();
  }

  /**
   * Get user's referral statistics
   */
  static async getReferralStats(userId: string) {
    const user = await User.findById(userId);
    if (!user) {
      throw new ApiError(404, "User not found");
    }

    const successfulReferrals = user.successfulReferrals;
    const milestoneReached = successfulReferrals >= 10;
    const extraReferralsBeyondTen = Math.max(0, successfulReferrals - 10);

    return {
      successfulReferrals,
      milestoneReached,
      totalCommissionEarned: user.totalCommissionEarned,
      extraReferralsBeyondTen,
    };
  }

  /**
   * Handle Stripe webhook events
   */
  static async handleWebhookEvent(event: Stripe.Event): Promise<void> {
    console.log(
      "\n[WEBHOOK] 🔔 Received event:",
      event.type,
      "- ID:",
      event.id,
    );
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        const userId = session.metadata?.userId;
        const type = session.metadata?.type;

        console.log(
          "[WEBHOOK] Session completed - Type:",
          type,
          "UserId:",
          userId,
        );

        if (!userId) {
          console.error("[WEBHOOK] ❌ No userId in session metadata");
          return;
        }

        if (type === "energy_card") {
          const paymentIntentId = session.payment_intent as string;
          const referralCode = session.metadata?.referralCode;
          console.log("[WEBHOOK] Processing energy card payment...");

          await this.processEnergyCardPayment(
            userId,
            paymentIntentId,
            referralCode,
          );
          console.log(
            "[WEBHOOK] ✅ Energy card payment processed successfully",
          );
        } else if (type === "subscription") {
          console.log("[WEBHOOK] Activating subscription...");
          await this.activateSubscription(userId);
          console.log("[WEBHOOK] ✅ Subscription activated successfully");
        }
        break;
      }

      default:
        console.log(`[WEBHOOK] ⚠️ Unhandled event type: ${event.type}`);
    }
    console.log("[WEBHOOK] Event processing completed\n");
  }
}
