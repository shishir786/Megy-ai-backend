import mongoose, { Schema } from "mongoose";
import { IOracleChat } from "./oracle-chat.interface.js";

const oracleChatSchema = new Schema<IOracleChat>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true,
    },
    messages: [
      {
        role: {
          type: String,
          enum: ["user", "oracle"],
          required: true,
        },
        content: { type: String, required: true },
        timestamp: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true },
);

export const OracleChat = mongoose.model<IOracleChat>(
  "OracleChat",
  oracleChatSchema,
);
