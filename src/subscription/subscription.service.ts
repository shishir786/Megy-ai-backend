import { SubscriptionPricing } from "./schema/subscription-pricing.model.js";
import { IapTransaction } from "./schema/iap-transaction.model.js";
import ApiError from "../utility/api-error.js";
import { RevenueCatService } from "./revenuecat.service.js";
import { User } from "../users/schema/user.model.js";

export class SubscriptionService {
  private static readonly DEFAULT_SUBSCRIPTION_PRICE_CENTS = 3999;

  private static readonly DEFAULT_ENERGY_CARD_PRICE_CENTS = 40000;

  private static readonly DEFAULT_MAX_ENERGY_CARDS = 1000;

  private static readonly DEFAULT_REFERRAL_MILESTONE = 10;

  private static async buildPricingDefaultsFromPlans() {
    const plans = await SubscriptionPricing.find({
      priceCents: { $ne: null },
      type: { $in: ["monthly", "yearly", "lifetime"] },
    }).select("name type priceCents");

    const monthlyPlan = plans.find((plan) => plan.type === "monthly");
    const lifetimePlan = plans.find((plan) => plan.type === "lifetime");

    return {
      subscriptionPriceCents:
        monthlyPlan?.priceCents ?? this.DEFAULT_SUBSCRIPTION_PRICE_CENTS,
      energyCardPriceCents:
        lifetimePlan?.priceCents ?? this.DEFAULT_ENERGY_CARD_PRICE_CENTS,
      maxEnergyCards: this.DEFAULT_MAX_ENERGY_CARDS,
      referralMilestone: this.DEFAULT_REFERRAL_MILESTONE,
    };
  }

  /**
   * Get pricing configuration
   */
  static async getPricing() {
    let pricing = await SubscriptionPricing.findOne({
      subscriptionPriceCents: { $ne: null },
      energyCardPriceCents: { $ne: null },
    });

    // If no config exists, create one from plan data (or defaults)
    if (!pricing) {
      const defaults = await this.buildPricingDefaultsFromPlans();
      pricing = await SubscriptionPricing.create({
        ...defaults,
        name: "Config",
        priceCents: defaults.subscriptionPriceCents,
        type: "monthly",
      });
      return pricing;
    }

    let shouldSave = false;

    if (pricing.subscriptionPriceCents == null) {
      pricing.subscriptionPriceCents = this.DEFAULT_SUBSCRIPTION_PRICE_CENTS;
      shouldSave = true;
    }

    if (pricing.energyCardPriceCents == null) {
      pricing.energyCardPriceCents = this.DEFAULT_ENERGY_CARD_PRICE_CENTS;
      shouldSave = true;
    }

    if (pricing.maxEnergyCards == null) {
      pricing.maxEnergyCards = this.DEFAULT_MAX_ENERGY_CARDS;
      shouldSave = true;
    }

    if (pricing.referralMilestone == null) {
      pricing.referralMilestone = this.DEFAULT_REFERRAL_MILESTONE;
      shouldSave = true;
    }

    if (shouldSave) {
      await pricing.save();
    }

    return pricing;
  }

  /**
   * Get plan documents for checkout cards (Standard, Premium, Energy Card)
   */
  static async getPlans() {
    const plans = await SubscriptionPricing.find({
      type: { $in: ["once", "monthly", "yearly", "lifetime"] },
      priceCents: { $ne: null },
    })
      .sort({ priceCents: 1, createdAt: 1 })
      .select("name type priceCents description eligibility");

    return plans
      .filter((plan) => plan.name?.trim().toLowerCase() !== "config")
      .map((plan) => ({
        id: plan._id.toString(),
        name: plan.name,
        type: plan.type,
        priceCents: plan.priceCents,
        priceEuros: plan.priceCents / 100,
        description: plan.description ?? "",
        eligibility: plan.eligibility ?? "",
      }));
  }

  /**
   * Resolve a subscription plan by id and ensure it is purchasable as subscription
   */
  static async getSubscriptionPlanById(planId: string) {
    const plan = await SubscriptionPricing.findById(planId).select(
      "name type priceCents description eligibility",
    );

    if (!plan) {
      throw new ApiError(404, "Subscription plan not found");
    }

    if (plan.type === "lifetime") {
      throw new ApiError(
        400,
        "Energy card is not purchasable from this endpoint",
      );
    }

    return {
      id: plan._id.toString(),
      name: plan.name,
      type: plan.type,
      priceCents: plan.priceCents,
      priceEuros: plan.priceCents / 100,
      description: plan.description ?? "",
      eligibility: plan.eligibility ?? "",
    };
  }

  /**
   * Get subscription price in cents
   */
  static async getSubscriptionPrice(): Promise<number> {
    const pricing = await this.getPricing();
    if (pricing.subscriptionPriceCents == null)
      throw new ApiError(500, "Missing subscription price");
    return pricing.subscriptionPriceCents;
  }

  /**
   * Get energy card price in cents
   */
  static async getEnergyCardPrice(): Promise<number> {
    const pricing = await this.getPricing();
    if (pricing.energyCardPriceCents == null)
      throw new ApiError(500, "Missing energy card price");
    return pricing.energyCardPriceCents;
  }

  /**
   * Update subscription price and optionally description
   */
  static async updateSubscriptionPrice(
    priceInCents: number,
    updatedBy: string,
    description?: string,
  ): Promise<void> {
    if (priceInCents < 100) {
      throw new ApiError(400, "Price must be at least €1.00 (100 cents)");
    }

    if (priceInCents > 100000) {
      throw new ApiError(400, "Price cannot exceed €1000.00");
    }

    const pricing = await this.getPricing();
    pricing.subscriptionPriceCents = priceInCents;
    pricing.updatedBy = updatedBy;
    if (description !== undefined) {
      pricing.description = description;
    }
    await pricing.save();
  }

  /**
   * Get paginated IAP transactions from the database for admin viewing
   */
  static async getIapTransactions(limit: number = 50, page: number = 1) {
    const skip = (page - 1) * limit;

    const transactions = await IapTransaction.find()
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("userId", "name email");

    const total = await IapTransaction.countDocuments();

    return {
      transactions,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Update a specific subscription plan's details
   */
  static async updatePlan(
    planId: string,
    updatedBy: string,
    priceInCents?: number,
    description?: string,
    eligibility?: string,
  ) {
    const plan = await SubscriptionPricing.findById(planId);

    if (!plan) {
      throw new ApiError(404, "Subscription plan not found");
    }

    if (priceInCents !== undefined) {
      if (priceInCents < 100) {
        throw new ApiError(400, "Price must be at least €1.00 (100 cents)");
      }
      if (priceInCents > 100000) {
        throw new ApiError(400, "Price cannot exceed €1000.00");
      }
      plan.priceCents = priceInCents;
    }

    if (description !== undefined) {
      plan.description = description;
    }

    if (eligibility !== undefined) {
      plan.eligibility = eligibility;
    }

    plan.updatedBy = updatedBy;
    await plan.save();

    return {
      id: plan._id.toString(),
      name: plan.name,
      type: plan.type,
      priceCents: plan.priceCents,
      priceEuros: plan.priceCents / 100,
      description: plan.description ?? "",
      eligibility: plan.eligibility ?? "",
    };
  }

  /**
   * Get all pricing info
   */
  static async getAllPricing() {
    const pricing = await this.getPricing();
    const plans = await this.getPlans();

    if (pricing.subscriptionPriceCents == null)
      throw new ApiError(500, "Missing subscription price");
    if (pricing.energyCardPriceCents == null)
      throw new ApiError(500, "Missing energy card price");

    const subscriptionPlans = plans.filter((plan) => plan.type !== "lifetime");
    const energyCardPlan =
      plans.find((plan) => plan.type === "lifetime") ?? null;

    return {
      subscriptionPlans,
      energyCardPlan,
      subscriptionPriceEuros: pricing.subscriptionPriceCents / 100,
      subscriptionPriceCents: pricing.subscriptionPriceCents,
      energyCardPriceEuros: pricing.energyCardPriceCents / 100,
      energyCardPriceCents: pricing.energyCardPriceCents,
      maxEnergyCards: pricing.maxEnergyCards,
      referralMilestone: pricing.referralMilestone,
      currency: "EUR",
    };
  }

  // ==================== RevenueCat Integration Methods ====================

  /**
   * Initialize user with RevenueCat
   * Call this when user signs up
   */
  static async initializeRevenueCat(userId: string) {
    const user = await User.findById(userId);
    if (!user) {
      throw new ApiError(404, "User not found");
    }

    // Initialize customer in RevenueCat
    await RevenueCatService.initializeCustomer(userId);

    // Store RevenueCat ID in user document (optional)
    // Could use user._id as the RevenueCat app user ID

    await user.save();
  }

  /**
   * Link RevenueCat customer ID to user
   * Call this after mobile app has RevenueCat customer ID
   */
  static async linkRevenueCatId(userId: string, revenueCatId: string) {
    const user = await User.findById(userId);
    if (!user) {
      throw new ApiError(404, "User not found");
    }

    // Store RevenueCat ID in user profile
    (user as any).revenueCatId = revenueCatId;
    await user.save();

    return user;
  }

  /**
   * Get user by RevenueCat ID
   * Used by webhook handler
   */
  static async getUserByRevenueCatId(revenueCatId: string) {
    return await User.findOne({ revenueCatId });
  }

  /**
   * Check subscription status using RevenueCat
   */
  static async checkRevenueCatSubscription(revenueCatId: string) {
    if (!revenueCatId) {
      throw new ApiError(400, "RevenueCat ID is required");
    }

    const hasSubscription =
      await RevenueCatService.hasActiveSubscription(revenueCatId);
    const expiryDate =
      await RevenueCatService.getSubscriptionExpiryDate(revenueCatId);

    return {
      hasActiveSubscription: hasSubscription,
      expiryDate,
      daysRemaining: expiryDate
        ? Math.ceil((expiryDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24))
        : 0,
    };
  }

  /**
   * Get user's entitlements from RevenueCat
   */
  static async getRevenueCatEntitlements(revenueCatId: string) {
    if (!revenueCatId) {
      throw new ApiError(400, "RevenueCat ID is required");
    }

    return await RevenueCatService.getActiveEntitlements(revenueCatId);
  }

  /**
   * Create transaction record from RevenueCat event
   * Called by webhook handler
   */
  static async createRevenueCatTransaction(
    userId: string,
    data: {
      appUserId: string;
      platform: string;
      productId: string;
      transactionId: string;
      purchaseDate: Date;
      expiryDate: Date;
      autoRenewing: boolean;
      eventType: string;
    },
  ) {
    // Check for duplicate
    const existing = await IapTransaction.findOne({
      userId,
      transactionId: data.transactionId,
    });

    if (existing) {
      // Update existing record with new data
      existing.status = "active";
      existing.expiryDate = data.expiryDate;
      existing.autoRenewing = data.autoRenewing;
      existing.metadata = {
        ...existing.metadata,
        eventType: data.eventType,
        lastUpdated: new Date(),
      };
      await existing.save();
      return existing;
    }

    // Create new transaction
    const transaction = new IapTransaction({
      userId,
      platform: data.platform,
      productId: data.productId,
      transactionId: data.transactionId,
      purchaseDate: data.purchaseDate,
      expiryDate: data.expiryDate,
      status: "active",
      autoRenewing: data.autoRenewing,
      metadata: {
        appUserId: data.appUserId,
        eventType: data.eventType,
        validatedAt: new Date(),
      },
    });

    await transaction.save();
    return transaction;
  }

  /**
   * Activate subscription for user
   */
  static async activateSubscription(userId: string) {
    const user = await User.findById(userId);
    if (!user) {
      throw new ApiError(404, "User not found");
    }

    user.isPremiumMember = true;
    user.subscriptionStatus = "active";
    user.everSubscribed = true;
    await user.save();

    return user;
  }

  /**
   * Deactivate subscription (expiry)
   */
  static async deactivateSubscription(userId: string) {
    const user = await User.findById(userId);
    if (!user) {
      throw new ApiError(404, "User not found");
    }

    user.isPremiumMember = false;
    user.subscriptionStatus = "canceled";
    await user.save();

    return user;
  }

  /**
   * Cancel subscription (user action)
   */
  static async cancelSubscription(userId: string) {
    const user = await User.findById(userId);
    if (!user) {
      throw new ApiError(404, "User not found");
    }

    user.isPremiumMember = false;
    user.subscriptionStatus = "canceled";
    await user.save();

    return user;
  }
}
