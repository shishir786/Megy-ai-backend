import { Document } from "mongoose";

export interface ISubscriptionPricing extends Document {
  name: string; // Standard, Premium, Gold NFC Energy Card
  priceCents: number;
  type: "once" | "monthly" | "lifetime";
  description?: string;
  eligibility?: string; // e.g. 'only if everSubscribed is false', etc
  updatedBy?: string;
  createdAt: Date;
  updatedAt: Date;
}
