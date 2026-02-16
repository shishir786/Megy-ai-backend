import mongoose from "mongoose";
import Stripe from "stripe";
import { User } from "../users/schema/user.model.js";
import ApiError from "../utility/api-error.js";
import { EnergyCard } from "./schema/energy-card.model.js";
import { Referral } from "./schema/referral.model.js";
import { StripeService } from "./stripe.service.js";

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
    priceId: string,
    successUrl: string,
    cancelUrl: string,
  ) {
    const user = await User.findById(userId);
    if (!user) {
      throw new ApiError(404, "User not found");
    }

    // Get or create Stripe customer
    let customerId = user.stripeCustomerId;
    if (!customerId) {
      customerId = await StripeService.getOrCreateCustomer(
        userId,
        user.email,
        user.fullname,
      );
      user.stripeCustomerId = customerId;
      await user.save();
    }

    const session = await StripeService.createSubscriptionCheckoutSession(
      customerId,
      priceId,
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

    // Get or create Stripe customer
    let customerId = user.stripeCustomerId;
    if (!customerId) {
      customerId = await StripeService.getOrCreateCustomer(
        userId,
        user.email,
        user.fullname,
      );
      user.stripeCustomerId = customerId;
      await user.save();
    }

    const session = await StripeService.createEnergyCardCheckoutSession(
      customerId,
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
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      // Double-check availability within transaction
      const soldCount = await EnergyCard.countDocuments({
        status: "paid",
      }).session(session);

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
        throw new ApiError(400, "Energy card already exists for this user");
      }

      // Create energy card record
      const energyCard = await EnergyCard.create(
        [
          {
            userId: userId,
            stripePaymentIntentId: paymentIntentId,
            amount: this.ENERGY_CARD_PRICE,
            status: "paid",
          },
        ],
        { session },
      );

      // Update user to lifetime member
      user.isLifetime = true;
      user.isPremiumMember = true;
      await user.save({ session });

      // Process referral if referral code was provided
      if (referralCode) {
        const referrer = await User.findOne({
          referralCode: referralCode,
        }).session(session);

        if (referrer && referrer._id.toString() !== userId) {
          // Check if referral already exists
          const existingReferral = await Referral.findOne({
            referredUserId: userId,
          }).session(session);

          if (!existingReferral) {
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

            // Update referred user's referredBy field
            user.referredBy = referrer._id;
            await user.save({ session });
          }
        }
      }

      await session.commitTransaction();
    } catch (error) {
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
    const user = await User.findById(userId);
    if (!user) {
      throw new ApiError(404, "User not found");
    }

    user.subscriptionStatus = "active";
    user.isPremiumMember = true;
    await user.save();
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
   * Handle failed payment
   */
  static async handlePaymentFailed(userId: string): Promise<void> {
    const user = await User.findById(userId);
    if (!user) {
      throw new ApiError(404, "User not found");
    }

    if (!user.isLifetime) {
      user.subscriptionStatus = "canceled";
      user.isPremiumMember = false;
      await user.save();
    }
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
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        const userId = session.metadata?.userId;
        const type = session.metadata?.type;

        if (!userId) {
          console.error("No userId in session metadata");
          return;
        }

        if (type === "energy_card") {
          const paymentIntentId = session.payment_intent as string;
          const referralCode = session.metadata?.referralCode;

          await this.processEnergyCardPayment(
            userId,
            paymentIntentId,
            referralCode,
          );
        } else if (type === "subscription") {
          await this.activateSubscription(userId);
        }
        break;
      }

      case "invoice.paid": {
        const invoice = event.data.object as Stripe.Invoice;
        const customerId = invoice.customer as string;

        // Find user by stripeCustomerId
        const user = await User.findOne({ stripeCustomerId: customerId });
        if (user) {
          await this.activateSubscription(user._id.toString());
        }
        break;
      }

      case "invoice.payment_failed": {
        const invoice = event.data.object as Stripe.Invoice;
        const customerId = invoice.customer as string;

        // Find user by stripeCustomerId
        const user = await User.findOne({ stripeCustomerId: customerId });
        if (user) {
          await this.handlePaymentFailed(user._id.toString());
        }
        break;
      }

      case "customer.subscription.deleted": {
        const subscription = event.data.object as Stripe.Subscription;
        const customerId = subscription.customer as string;

        const user = await User.findOne({ stripeCustomerId: customerId });
        if (user) {
          await this.cancelSubscription(user._id.toString());
        }
        break;
      }

      default:
        console.log(`Unhandled event type: ${event.type}`);
    }
  }
}
