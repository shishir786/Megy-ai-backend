import { Document, Types } from "mongoose";

export interface IDailyHoroscope extends Document {
  userId: Types.ObjectId;
  date: string; // ISO date string (YYYY-MM-DD)
  prediction: string;
  advice: string;
  affirmation: string;
  energy: string;
  luckyHour: string;
  challenges: string[];
  opportunities: string[];
  language: "English" | "German" | "Slovenian";
  createdAt: Date;
  expiresAt: Date; // For TTL index (auto-delete after 30 days)
}
