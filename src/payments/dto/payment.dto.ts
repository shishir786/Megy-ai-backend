export interface CreateSubscriptionSessionDto {
  priceId: string;
  successUrl: string;
  cancelUrl: string;
}

export interface CreateEnergyCardSessionDto {
  successUrl: string;
  cancelUrl: string;
  referralCode?: string;
}

export interface StripeWebhookDto {
  signature: string;
  payload: Buffer;
}
