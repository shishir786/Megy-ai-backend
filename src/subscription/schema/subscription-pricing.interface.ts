import { Document } from "mongoose";

export interface ISubscriptionPricing extends Document {
  name: string; // Standard, Premium, Gold NFC Energy Card
  priceCents: number;
  type: "once" | "monthly" | "yearly" | "lifetime";
  description?: string;
  eligibility?: string; // e.g. 'only if everSubscribed is false', etc
  updatedBy?: string;
  createdAt: Date;
  updatedAt: Date;
  // Added fields for pricing and limits
  subscriptionPriceCents?: number;
  energyCardPriceCents?: number;
  maxEnergyCards?: number;
  referralMilestone?: number;
}
