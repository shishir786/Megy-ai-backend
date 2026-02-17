export interface CreateSubscriptionSessionDto {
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
