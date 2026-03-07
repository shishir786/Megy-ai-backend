import { Document, Types } from "mongoose";

export interface IPetScan extends Document {
  userId: Types.ObjectId;
  petImageUrl: string;
  petType: string; // e.g., "dog", "cat", etc.
  petName?: string;

  // Analysis results
  compatibility: {
    score: number; // 0-100
    verdict: "excellent" | "good" | "neutral" | "challenging";
    description: string;
  };

  petHoroscope: {
    sunSign: string;
    traits: string[];
    compatibility: string;
    advice: string;
  };

  // Generated share image
  shareImageUrl?: string;
  language: "English" | "German" | "Slovenian";

  createdAt: Date;
  updatedAt: Date;
}
