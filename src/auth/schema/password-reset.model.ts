import mongoose from "mongoose";
import {
  IPasswordReset,
  IPasswordResetModel,
} from "./password-reset.interface.js";

const passwordResetSchema = new mongoose.Schema<IPasswordReset>(
  {
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    hashedOTP: {
      type: String,
      required: true,
    },
    otpCreatedAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
    otpExpiresAt: {
      type: Date,
      required: true,
    },
    attempts: {
      type: Number,
      default: 0,
    },
    lastAttempt: {
      type: Date,
    },
    isUsed: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  },
);

// Index for faster lookups
passwordResetSchema.index({ email: 1 });
passwordResetSchema.index({ otpExpiresAt: 1 }, { expireAfterSeconds: 0 });

// Static method to clean expired OTPs
passwordResetSchema.statics.cleanExpiredOTPs =
  async function (): Promise<void> {
    const now = new Date();
    await this.deleteMany({
      $or: [{ otpExpiresAt: { $lt: now } }, { isUsed: true }],
    });
  };

// Static method to find active OTP
passwordResetSchema.statics.findActiveOTP = async function (
  email: string,
): Promise<IPasswordReset | null> {
  const now = new Date();
  return await this.findOne({
    email: email,
    otpExpiresAt: { $gt: now },
    isUsed: false,
  });
};

const PasswordReset = mongoose.model<IPasswordReset, IPasswordResetModel>(
  "PasswordReset",
  passwordResetSchema,
);

export default PasswordReset;

// Re-export interfaces for convenience
export type {
  IPasswordReset,
  IPasswordResetModel,
} from "./password-reset.interface.js";
