import mongoose, { Schema } from "mongoose";

/**
 * Interface for IAP transaction document
 */
export interface IIapTransaction {
  _id?: string;
  userId: mongoose.Schema.Types.ObjectId;
  platform: "ios" | "android";
  productId: string;
  transactionId: string; // Original transaction ID or order ID
  originalTransactionId?: string; // iOS original transaction ID for renewals
  purchaseDate: Date;
  expiryDate: Date;
  cancellationDate?: Date;
  status: "active" | "expired" | "cancelled" | "refunded";
  autoRenewing: boolean;
  receipt?: string; // Encrypted receipt/token if needed for future lookups
  metadata?: Record<string, any>; // Additional data from store
  createdAt?: Date;
  updatedAt?: Date;
}

/**
 * IAP Transaction Schema - stores all IAP purchases from App Store and Play Store
 */
const iapTransactionSchema = new Schema<IIapTransaction>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    platform: {
      type: String,
      enum: ["ios", "android"],
      required: true,
    },
    productId: {
      type: String,
      required: true,
      index: true,
    },
    transactionId: {
      type: String,
      required: true,
      unique: true,
      index: true, // Prevent duplicate transactions
    },
    originalTransactionId: {
      type: String,
      default: null,
      index: true, // For tracking renewals
    },
    purchaseDate: {
      type: Date,
      required: true,
    },
    expiryDate: {
      type: Date,
      required: true,
      index: true,
    },
    cancellationDate: {
      type: Date,
      default: null,
    },
    status: {
      type: String,
      enum: ["active", "expired", "cancelled", "refunded"],
      default: "active",
      index: true,
    },
    autoRenewing: {
      type: Boolean,
      default: true,
    },
    receipt: {
      type: String,
      default: null,
      // Note: Consider encrypting this in production
    },
    metadata: {
      type: Schema.Types.Mixed,
      default: {},
    },
  },
  { timestamps: true },
);

// Index for finding active subscriptions for a user
iapTransactionSchema.index({ userId: 1, status: 1, expiryDate: 1 });

// Index for finding recent purchases
iapTransactionSchema.index({ createdAt: -1 });

export const IapTransaction = mongoose.model<IIapTransaction>(
  "IapTransaction",
  iapTransactionSchema,
);
