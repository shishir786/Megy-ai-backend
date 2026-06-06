import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import mongoose, { Schema } from "mongoose";
import { v4 as uuidv4 } from "uuid";
import { JWTPayload, RefreshTokenPayload } from "../../auth/dto/auth.dto.js";
import { IUser, IUserModel } from "./user.interface.js";

// User Schema
const userSchema = new Schema<IUser>(
  {
    // Optional birth details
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
      required: true,
      unique: true,
      trim: true,
    },
    password: { type: String, required: true, minlength: 6 },
    gender: { type: String, enum: ["male", "female", "other"], default: null },
    language: { type: String, required: true, default: "English" },
    dateOfBirth: { type: Date, default: null },
    timeOfBirth: { type: String, default: null },
    birthLocation: { type: String, default: null },
    birthTimezoneId: { type: String, default: null },
    birthCoordinates: {
      latitude: { type: Number, default: null },
      longitude: { type: Number, default: null },
    },
    avatar: { type: String, default: "" },
    isPremiumMember: { type: Boolean, default: false },
    premiumExpiresAt: { type: Date, default: null },
    role: {
      type: String,
      enum: ["user", "provider"],
      default: "user",
    },
    isBlocked: { type: Boolean, default: false },
    isEmailVerified: { type: Boolean, default: false },
    emailVerificationExpiresAt: { type: Date, default: null },
    refreshToken: { type: String },

    // Payment & Subscription fields
    subscriptionStatus: {
      type: String,
      enum: ["free", "active", "canceled"],
      default: "free",
    },
    isLifetime: { type: Boolean, default: false },

    // Referral fields
    referralCode: {
      type: String,
      unique: true,
      default: () => uuidv4().substring(0, 8).toUpperCase(),
    },
    referredBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    successfulReferrals: { type: Number, default: 0 },
    totalCommissionEarned: { type: Number, default: 0 },
    // Track if user has ever subscribed to any plan or energy card
    everSubscribed: { type: Boolean, default: false },
  },
  { timestamps: true },
);

// TTL Index: Auto-delete unverified users after 1 hour
userSchema.index(
  { emailVerificationExpiresAt: 1 },
  {
    expireAfterSeconds: 0,
    sparse: true, // Only apply to documents where emailVerificationExpiresAt exists
  },
);

// Middleware: lowercase gender before validation
userSchema.pre("validate", function (next) {
  if (this.gender && typeof this.gender === "string") {
    this.gender = this.gender.toLowerCase() as any;
  }
  next();
});

// Middleware: hash password before saving
userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

// Methods: password check
userSchema.methods.isPasswordCorrect = async function (
  password: string,
): Promise<boolean> {
  return await bcrypt.compare(password, this.password);
};

// Methods: JWT tokens
userSchema.methods.generateAccessToken = function (): string {
  const payload: JWTPayload = {
    _id: this._id,
    email: this.email,
    fullname: this.fullname,
    role: this.role,
  };

  return jwt.sign(payload, process.env.ACCESS_TOKEN_SECRET!, {
    expiresIn: process.env.ACCESS_TOKEN_EXPIRY!,
  } as jwt.SignOptions) as string;
};

userSchema.methods.generateRefreshToken = function (): string {
  const payload: RefreshTokenPayload = {
    _id: this._id,
    role: this.role,
  };

  return jwt.sign(payload, process.env.REFRESH_TOKEN_SECRET!, {
    expiresIn: process.env.REFRESH_TOKEN_EXPIRY!,
  } as jwt.SignOptions) as string;
};

export const User = mongoose.model<IUser, IUserModel>("User", userSchema);

// Re-export interfaces for convenience
export type { IUser, IUserModel } from "./user.interface.js";
