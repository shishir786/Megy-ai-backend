import { Document, Types } from "mongoose";

export interface IEnergyCard extends Document {
  userId: Types.ObjectId;
  stripePaymentIntentId: string;
  amount: number;
  status: "paid" | "refunded";
  createdAt: Date;
  updatedAt: Date;
}
