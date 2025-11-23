import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import mongoose, { Schema } from "mongoose";
import { IAdmin, IAdminModel } from "./admin.interface.js";

// Admin JWT Payloads
export interface AdminJWTPayload {
  _id: string;
  email: string;
  fullname: string;
  role: "admin" | "superadmin";
}

export interface AdminRefreshTokenPayload {
  _id: string;
  role: "admin" | "superadmin";
}

// Admin Schema
const adminSchema = new Schema<IAdmin>(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    fullname: { type: String, required: true, trim: true },
    mobile: {
      type: String,
      required: false,
      unique: true,
      sparse: true,
      trim: true,
    },
    password: { type: String, required: true, minlength: 6 },
    avatar: { type: String, default: "" },
    role: {
      type: String,
      enum: ["admin", "superadmin"],
      default: "admin",
    },
    refreshToken: { type: String },
  },
  { timestamps: true },
);

// Middleware: hash password before saving
adminSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

// Methods: password check
adminSchema.methods.isPasswordCorrect = async function (
  password: string,
): Promise<boolean> {
  return await bcrypt.compare(password, this.password);
};

// Methods: JWT tokens
adminSchema.methods.generateAccessToken = function (): string {
  const payload: AdminJWTPayload = {
    _id: this._id,
    email: this.email,
    fullname: this.fullname,
    role: this.role,
  };

  return jwt.sign(payload, process.env.ACCESS_TOKEN_SECRET!, {
    expiresIn: process.env.ACCESS_TOKEN_EXPIRY!,
  } as jwt.SignOptions) as string;
};

adminSchema.methods.generateRefreshToken = function (): string {
  const payload: AdminRefreshTokenPayload = {
    _id: this._id,
    role: this.role,
  };

  return jwt.sign(payload, process.env.REFRESH_TOKEN_SECRET!, {
    expiresIn: process.env.REFRESH_TOKEN_EXPIRY!,
  } as jwt.SignOptions) as string;
};

export const Admin = mongoose.model<IAdmin, IAdminModel>("Admin", adminSchema);

// Re-export interfaces for convenience
export type { IAdmin, IAdminModel } from "./admin.interface.js";
