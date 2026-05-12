import mongoose, { Schema } from "mongoose";
import { IEnergyCard } from "./energy-card.interface.js";

const energyCardSchema = new Schema<IEnergyCard>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    stripePaymentIntentId: {
      type: String,
      required: true,
      unique: true,
    },
    amount: {
      type: Number,
      required: true,
      default: 400,
    },
    certificateNumber: {
      type: Number,
      required: true,
    },
    status: {
      type: String,
      enum: ["paid", "refunded"],
      default: "paid",
      required: true,
    },
  },
  { timestamps: true },
);

// Index for faster queries
energyCardSchema.index({ userId: 1 });
energyCardSchema.index({ status: 1 });

export const EnergyCard = mongoose.model<IEnergyCard>(
  "EnergyCard",
  energyCardSchema,
);

export type { IEnergyCard } from "./energy-card.interface.js";
