import mongoose, { Schema } from "mongoose";
import { IOracleChat } from "./oracle-chat.interface.js";

const MAX_STORED_MESSAGES = 50;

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

// Pre-save hook: trim old messages to prevent unbounded growth
oracleChatSchema.pre("save", function (next) {
  if (this.messages.length > MAX_STORED_MESSAGES) {
    // Keep only the most recent messages
    this.messages = this.messages.slice(-MAX_STORED_MESSAGES);
  }
  next();
});

export const OracleChat = mongoose.model<IOracleChat>(
  "OracleChat",
  oracleChatSchema,
);
