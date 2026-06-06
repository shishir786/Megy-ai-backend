import { Document, Model, Types } from "mongoose";

// User Interface
export interface IUser extends Document {
  email: string;
  fullname: string;
  mobile: string;
  password: string;
  // Optional birth details
  gender?: "male" | "female" | "other" | "Male" | "Female" | "Other" | "MALE" | "FEMALE" | "OTHER";
  language: "English" | "German" | "Slovenian";
  dateOfBirth?: Date;
  timeOfBirth?: string;
  birthLocation?: string;
  birthTimezoneId?: string;
  birthCoordinates?: {
    latitude?: number;
    longitude?: number;
  };
  avatar: string;
  isPremiumMember: boolean;
  premiumExpiresAt?: Date | null;
  // Track if user has ever subscribed to any plan or energy card
  everSubscribed?: boolean;
  role: "user" | "admin";
  isBlocked: boolean;
  isEmailVerified: boolean;
  emailVerificationExpiresAt: Date | null;
  refreshToken?: string;

  // Payment & Subscription fields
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
