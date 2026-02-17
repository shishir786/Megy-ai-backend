import { SubscriptionPricing } from "./schema/subscription-pricing.model.js";
import ApiError from "../utility/api-error.js";

export class SubscriptionService {
  /**
   * Get pricing configuration
   */
  static async getPricing() {
    let pricing = await SubscriptionPricing.findOne();

    // If no pricing exists, create default
    if (!pricing) {
      pricing = await SubscriptionPricing.create({
        subscriptionPriceCents: 10000, // €100
        energyCardPriceCents: 40000, // €400
        maxEnergyCards: 1000,
        referralMilestone: 10,
      });
    }

    return pricing;
  }

  /**
   * Get subscription price in cents
   */
  static async getSubscriptionPrice(): Promise<number> {
    const pricing = await this.getPricing();
    return pricing.subscriptionPriceCents;
  }

  /**
   * Get energy card price in cents
   */
  static async getEnergyCardPrice(): Promise<number> {
    const pricing = await this.getPricing();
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
   * Update energy card price
   */
  static async updateEnergyCardPrice(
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
    pricing.energyCardPriceCents = priceInCents;
    pricing.updatedBy = updatedBy;
    await pricing.save();
  }

  /**
   * Get all pricing info
   */
  static async getAllPricing() {
    const pricing = await this.getPricing();
    return {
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
