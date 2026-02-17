import { Document } from "mongoose";

export interface ISubscriptionPricing extends Document {
  subscriptionPriceCents: number;
  energyCardPriceCents: number;
  maxEnergyCards: number;
  referralMilestone: number;
  updatedBy?: string;
  createdAt: Date;
  updatedAt: Date;
}
