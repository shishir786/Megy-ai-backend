export interface UpdateSubscriptionPriceDto {
  priceInEuros: number;
}

export interface UpdateEnergyCardPriceDto {
  priceInEuros: number;
}

export interface SubscriptionPricingResponseDto {
  subscriptionPriceEuros: number;
  subscriptionPriceCents: number;
  energyCardPriceEuros: number;
  energyCardPriceCents: number;
  maxEnergyCards: number;
  referralMilestone: number;
  currency: string;
}
