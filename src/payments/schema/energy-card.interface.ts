import { Document, Types } from "mongoose";

export interface IEnergyCard extends Document {
  userId: Types.ObjectId;
  stripePaymentIntentId: string;
  amount: number;
  certificateNumber?: number;
  status: "paid" | "refunded";
  createdAt: Date;
  updatedAt: Date;
}
