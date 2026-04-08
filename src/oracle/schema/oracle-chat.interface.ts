import { Document, Types } from "mongoose";

export interface IOracleMessage {
  role: "user" | "oracle";
  content: string;
  timestamp: Date;
}

export interface IOracleChat extends Document {
  userId: Types.ObjectId;
  messages: IOracleMessage[];
  createdAt: Date;
  updatedAt: Date;
}
