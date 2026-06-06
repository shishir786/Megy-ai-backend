import mongoose, { Schema } from "mongoose";
import { ISubscriptionPricing } from "./subscription-pricing.interface.js";

const subscriptionPricingSchema = new Schema<ISubscriptionPricing>(
  {
    name: { type: String, required: true },
    priceCents: { type: Number, required: true },
    type: {
      type: String,
      enum: ["once", "monthly", "yearly", "lifetime"],
      required: true,
    },
    description: { type: String },
    eligibility: { type: String },
    updatedBy: { type: String, default: null },
    // Added fields for pricing and limits
    subscriptionPriceCents: { type: Number, default: null },
    energyCardPriceCents: { type: Number, default: null },
    maxEnergyCards: { type: Number, default: null },
    referralMilestone: { type: Number, default: null },
  },
  { timestamps: true },
);

export const SubscriptionPricing = mongoose.model<ISubscriptionPricing>(
  "SubscriptionPricing",
  subscriptionPricingSchema,
);

export type { ISubscriptionPricing } from "./subscription-pricing.interface.js";
