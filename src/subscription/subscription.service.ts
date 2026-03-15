import { SubscriptionPricing } from "./schema/subscription-pricing.model.js";
import ApiError from "../utility/api-error.js";

export class SubscriptionService {
  private static readonly DEFAULT_SUBSCRIPTION_PRICE_CENTS = 10000;

  private static readonly DEFAULT_ENERGY_CARD_PRICE_CENTS = 40000;

  private static readonly DEFAULT_MAX_ENERGY_CARDS = 1000;

  private static readonly DEFAULT_REFERRAL_MILESTONE = 10;

  private static async buildPricingDefaultsFromPlans() {
    const plans = await SubscriptionPricing.find({
      priceCents: { $ne: null },
      type: { $in: ["monthly", "lifetime"] },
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
      type: { $in: ["once", "monthly", "lifetime"] },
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
   * Update subscription price
   */
  static async updateSubscriptionPrice(
    priceInCents: number,
    updatedBy: string,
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
    await pricing.save();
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
}
