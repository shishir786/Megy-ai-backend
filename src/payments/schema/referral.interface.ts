import { Document, Types } from "mongoose";

export interface IReferral extends Document {
  referrerId: Types.ObjectId;
  referredUserId: Types.ObjectId;
  energyCardId: Types.ObjectId;
  status: "confirmed";
  createdAt: Date;
  updatedAt: Date;
}
