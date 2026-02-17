import mongoose, { Schema } from "mongoose";
import { ISubscriptionPricing } from "./subscription-pricing.interface.js";

const subscriptionPricingSchema = new Schema<ISubscriptionPricing>(
  {
    subscriptionPriceCents: {
      type: Number,
      required: true,
      default: 10000, // €100
    },
    energyCardPriceCents: {
      type: Number,
      required: true,
      default: 40000, // €400
    },
    maxEnergyCards: {
      type: Number,
      required: true,
      default: 1000,
    },
    referralMilestone: {
      type: Number,
      required: true,
      default: 10,
    },
    updatedBy: {
      type: String,
      default: null,
    },
  },
  { timestamps: true },
);

export const SubscriptionPricing = mongoose.model<ISubscriptionPricing>(
  "SubscriptionPricing",
  subscriptionPricingSchema,
);

export type { ISubscriptionPricing } from "./subscription-pricing.interface.js";
