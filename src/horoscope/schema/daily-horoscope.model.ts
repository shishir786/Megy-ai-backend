import mongoose, { Schema } from "mongoose";
import { IDailyHoroscope } from "./daily-horoscope.interface.js";

const dailyHoroscopeSchema = new Schema<IDailyHoroscope>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    date: {
      type: String, // ISO format: YYYY-MM-DD
      required: true,
    },
    prediction: {
      type: String,
      required: true,
    },
    advice: {
      type: String,
      required: true,
    },
    affirmation: {
      type: String,
      required: true,
    },
    energy: {
      type: String, // e.g., "High", "Moderate", "Low"
      required: true,
    },
    luckyHour: {
      type: String,
      required: true,
    },
    challenges: {
      type: [String],
      default: [],
    },
    opportunities: {
      type: [String],
      default: [],
    },
    language: {
      type: String,
      enum: ["English", "German", "Slovenian"],
      default: "English",
      required: true,
    },
    expiresAt: {
      type: Date,
      default: () => new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
    },
  },
  {
    timestamps: true,
  },
);

// Compound unique index: same date per user
dailyHoroscopeSchema.index({ userId: 1, date: 1 }, { unique: true });

// TTL index: auto-delete after 30 days
dailyHoroscopeSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const DailyHoroscope = mongoose.model<IDailyHoroscope>(
  "DailyHoroscope",
  dailyHoroscopeSchema,
);
