export interface UpdateSubscriptionPriceDto {
  priceInEuros: number;
}

export interface PricingPlanDto {
  id: string;
  name: string;
  type: "once" | "monthly" | "yearly" | "lifetime";
  priceCents: number;
  priceEuros: number;
  description: string;
  eligibility: string;
}

export interface SubscriptionPricingResponseDto {
  subscriptionPlans: PricingPlanDto[];
  energyCardPlan: PricingPlanDto | null;
  subscriptionPriceEuros: number;
  subscriptionPriceCents: number;
  energyCardPriceEuros: number;
  energyCardPriceCents: number;
  maxEnergyCards: number;
  referralMilestone: number;
  currency: string;
}
