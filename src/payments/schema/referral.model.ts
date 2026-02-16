import mongoose, { Schema } from "mongoose";
import { IReferral } from "./referral.interface.js";

const referralSchema = new Schema<IReferral>(
  {
    referrerId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    referredUserId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    energyCardId: {
      type: Schema.Types.ObjectId,
      ref: "EnergyCard",
      required: true,
    },
    status: {
      type: String,
      enum: ["confirmed"],
      default: "confirmed",
      required: true,
    },
  },
  { timestamps: true },
);

// Indexes for faster queries
referralSchema.index({ referrerId: 1 });
referralSchema.index({ referredUserId: 1 });
referralSchema.index({ energyCardId: 1 });

// Prevent duplicate referrals
referralSchema.index({ referredUserId: 1 }, { unique: true });

export const Referral = mongoose.model<IReferral>("Referral", referralSchema);

export type { IReferral } from "./referral.interface.js";
