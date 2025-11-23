import { Document, Model } from "mongoose";

// User Interface
export interface IUser extends Document {
  _id: string;
  email: string;
  fullname: string;
  mobile: string;
  password: string;
  avatar: string;
  isPremiumMember: boolean;
  role: "user" | "admin";
  isBlocked: boolean;
  refreshToken?: string;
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
