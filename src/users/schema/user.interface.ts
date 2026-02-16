import { Document, Model, Types } from "mongoose";

// User Interface
export interface IUser extends Document {
  email: string;
  fullname: string;
  mobile: string;
  password: string;
  avatar: string;
  isPremiumMember: boolean;
  role: "user" | "admin";
  isBlocked: boolean;
  isEmailVerified: boolean;
  emailVerificationExpiresAt: Date | null;
  refreshToken?: string;

  // Payment & Subscription fields
  stripeCustomerId?: string;
  subscriptionStatus: "free" | "active" | "canceled";
  isLifetime: boolean;

  // Referral fields
  referralCode: string;
  referredBy?: Types.ObjectId;
  successfulReferrals: number;
  totalCommissionEarned: number;

  createdAt: Date;
  updatedAt: Date;

  // Methods
  isPasswordCorrect(password: string): Promise<boolean>;
  generateAccessToken(): string;
  generateRefreshToken(): string;
}

export interface IUserModel extends Model<IUser> {
  // Static methods if any
}
