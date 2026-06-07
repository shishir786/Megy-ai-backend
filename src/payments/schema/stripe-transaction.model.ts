import mongoose, { Schema } from "mongoose";
import { IStripeTransaction } from "./stripe-transaction.interface.js";

const stripeTransactionSchema = new Schema<IStripeTransaction>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    stripeSessionId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    stripePaymentIntentId: {
      type: String,
      index: true,
    },
    type: {
      type: String,
      enum: ["subscription", "energy_card"],
      required: true,
    },
    amountCents: {
      type: Number,
      required: true,
    },
    currency: {
      type: String,
      required: true,
      default: "eur",
    },
    status: {
      type: String,
      required: true,
      default: "completed",
    },
    planId: {
      type: String,
    },
    referralCode: {
      type: String,
    },
    metadata: {
      type: Schema.Types.Mixed,
      default: {},
    },
  },
  { timestamps: true },
);

stripeTransactionSchema.index({ createdAt: -1 });

export const StripeTransaction = mongoose.model<IStripeTransaction>(
  "StripeTransaction",
  stripeTransactionSchema,
);

export type { IStripeTransaction } from "./stripe-transaction.interface.js";
