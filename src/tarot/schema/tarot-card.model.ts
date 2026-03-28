import mongoose, { Schema } from "mongoose";
import {
  ITarotCard,
  ITarotReading,
  IFreeDraw,
  ICardReading,
} from "./tarot-card.interface.js";

// Tarot Card Schema
const tarotCardSchema = new Schema<ITarotCard>(
  {
    code: { type: String, required: true, unique: true }, // SE-00, SE-01, etc.
    name: { type: String, required: true },
    suit: { type: String, default: null }, // MAJOR_ARCANA, WANDS, CUPS, SWORDS, PENTACLES
    number: { type: Number, default: null },
    coreMeaning: { type: String, required: true },
    keyThemes: { type: [String], required: true },
    archetypeEnergy: { type: String, required: true },
    symbolism: { type: [String], required: true },
    foundationalGuidance: { type: String, required: true },
    imagePath: { type: String, required: true }, // e.g., /cards/SE-00.png
    isPremium: { type: Boolean, default: false },
  },
  { timestamps: true },
);

// Card Reading Schema (Nested)
const cardReadingSchema = new Schema<ICardReading>(
  {
    cardCode: { type: String, required: true },
    cardName: { type: String, required: true },
    position: { type: String, default: null }, // For spreads
    personalMessage: { type: String, required: true },
    energeticInsight: { type: String, required: true },
    actionGuidance: { type: String, required: true },
    hiddenPattern: { type: String, required: true },
  },
  { _id: false },
);

// Tarot Reading Schema
const tarotReadingSchema = new Schema<ITarotReading>(
  {
    userId: { type: String, required: true },
    cards: { type: [String], required: true }, // Array of card codes
    spreadType: {
      type: String,
      enum: [
        "free",
        "three_card",
        "celtic_cross",
        "relationship_spread",
        "career_path",
      ],
      required: true,
    },
    readings: { type: [cardReadingSchema], required: true },
    spreadNarrative: { type: String, default: null },
    finalPrediction: { type: String, default: null },
    finalAdvice: { type: String, default: null },
    unifiedInterpretation: { type: String, default: null },
  },
  { timestamps: true },
);

// Free Draw Schema
const freeDrawSchema = new Schema<IFreeDraw>(
  {
    userId: { type: String, required: true, unique: true },
    lastDrawDate: { type: Date, required: true },
    cardCode: { type: String, required: true },
    cardName: { type: String, required: true },
    reading: { type: cardReadingSchema, required: true },
    canDrawAgain: { type: Boolean, default: false },
    nextDrawTime: { type: Date, default: null },
    language: {
      type: String,
      enum: ["English", "German", "Slovenian"],
      default: "English",
    },
  },
  { timestamps: true },
);

export const TarotCard = mongoose.model<ITarotCard>(
  "TarotCard",
  tarotCardSchema,
);
export const TarotReading = mongoose.model<ITarotReading>(
  "TarotReading",
  tarotReadingSchema,
);
export const FreeDraw = mongoose.model<IFreeDraw>("FreeDraw", freeDrawSchema);

export type {
  ITarotCard,
  ITarotReading,
  IFreeDraw,
  ICardReading,
} from "./tarot-card.interface.js";
