import { Document, Types } from "mongoose";

export interface IStripeTransaction extends Document {
  userId: Types.ObjectId;
  stripeSessionId: string;
  stripePaymentIntentId?: string;
  type: "subscription" | "energy_card";
  amountCents: number;
  currency: string;
  status: string;
  planId?: string;
  referralCode?: string;
  metadata?: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}
