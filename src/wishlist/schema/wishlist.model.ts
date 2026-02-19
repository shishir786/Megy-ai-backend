import mongoose, { Schema, Document } from "mongoose";

export interface IWishlist extends Document {
  email: string;
  createdAt: Date;
  updatedAt: Date;
}

const wishlistSchema = new Schema<IWishlist>(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
  },
  { timestamps: true },
);

// Index for faster queries
wishlistSchema.index({ email: 1 });
wishlistSchema.index({ createdAt: -1 });

export const Wishlist = mongoose.model<IWishlist>("Wishlist", wishlistSchema);
