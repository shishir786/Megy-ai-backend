import mongoose, { Schema } from "mongoose";
import { IPetScan } from "./pet-scan.interface.js";

const petScanSchema = new Schema<IPetScan>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    petImageUrl: {
      type: String,
      required: true,
    },
    petType: {
      type: String,
      required: true,
    },
    petName: {
      type: String,
    },
    compatibility: {
      score: { type: Number, required: true },
      verdict: {
        type: String,
        enum: ["excellent", "good", "neutral", "challenging"],
        required: true,
      },
      description: { type: String, required: true },
    },
    petHoroscope: {
      sunSign: { type: String, required: true },
      traits: [{ type: String }],
      compatibility: { type: String, required: true },
      advice: { type: String, required: true },
    },
    shareImageUrl: {
      type: String,
    },
    language: {
      type: String,
      enum: ["English", "German", "Slovenian"],
      default: "English",
    },
  },
  {
    timestamps: true,
  },
);

export const PetScan = mongoose.model<IPetScan>("PetScan", petScanSchema);
