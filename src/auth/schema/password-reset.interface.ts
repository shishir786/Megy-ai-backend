import { Document, Model } from "mongoose";

// PasswordReset Interface
export interface IPasswordReset extends Document {
  _id: string;
  email: string;
  hashedOTP: string;
  otpCreatedAt: Date;
  otpExpiresAt: Date;
  attempts: number;
  lastAttempt?: Date;
  isUsed: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface IPasswordResetModel extends Model<IPasswordReset> {
  cleanExpiredOTPs(): Promise<void>;
  findActiveOTP(email: string): Promise<IPasswordReset | null>;
}
