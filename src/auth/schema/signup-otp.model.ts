import mongoose, { Schema } from "mongoose";
import { Document } from "mongoose";

// SignupOTP Interface
export interface ISignupOTP extends Document {
  email: string;
  hashedOTP: string;
  createdAt: Date;
  expiresAt: Date;
}

// SignupOTP Schema
const signupOTPSchema = new Schema<ISignupOTP>(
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
    createdAt: {
      type: Date,
      default: () => new Date(),
    },
    expiresAt: {
      type: Date,
      default: () => new Date(Date.now() + 10 * 60 * 1000), // 10 minutes from now
    },
  },
  { timestamps: false },
);

// Index to auto-delete expired OTPs
signupOTPSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const SignupOTP = mongoose.model<ISignupOTP>(
  "SignupOTP",
  signupOTPSchema,
);
