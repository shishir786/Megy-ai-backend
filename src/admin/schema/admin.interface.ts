import { Document, Model } from "mongoose";

// Admin Interface
export interface IAdmin extends Document {
  _id: string;
  email: string;
  fullname: string;
  mobile?: string;
  password: string;
  avatar: string;
  role: "admin" | "superadmin";
  refreshToken?: string;
  createdAt: Date;
  updatedAt: Date;

  // Methods
  isPasswordCorrect(password: string): Promise<boolean>;
  generateAccessToken(): string;
  generateRefreshToken(): string;
}

export interface IAdminModel extends Model<IAdmin> {
  // Static methods if any
}
