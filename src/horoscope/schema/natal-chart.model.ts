import mongoose, { Schema } from "mongoose";
import { INatalChart } from "./natal-chart.interface.js";

const natalChartSchema = new Schema<INatalChart>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },

    birthInfo: {
      name: { type: String },
      gender: { type: String },
      dateOfBirth: { type: String },
      timeOfBirth: { type: String },
      location: { type: String },
      timezone: { type: String },
      coordinates: {
        latitude: { type: String },
        longitude: { type: String },
      },
    },

    ascendant: {
      sign: { type: String },
      degree: { type: String },
    },

    midheaven: {
      sign: { type: String },
      degree: { type: String },
    },

    sunSign: {
      sign: { type: String },
      degree: { type: String },
      house: { type: String },
    },

    moonSign: {
      sign: { type: String },
      degree: { type: String },
      house: { type: String },
    },

    planetaryPositions: [
      {
        planet: { type: String },
        sign: { type: String },
        degree: { type: String },
        house: { type: String },
        retrograde: { type: Boolean, default: false },
      },
    ],

    houseCusps: [
      {
        house: { type: Number },
        label: { type: String },
        sign: { type: String },
        degree: { type: String },
      },
    ],

    elements: {
      fire: { type: Number, default: 0 },
      earth: { type: Number, default: 0 },
      air: { type: Number, default: 0 },
      water: { type: Number, default: 0 },
    },

    modalities: {
      cardinal: { type: Number, default: 0 },
      fixed: { type: Number, default: 0 },
      mutable: { type: Number, default: 0 },
    },

    majorAspects: [
      {
        planet1: { type: String },
        planet2: { type: String },
        aspect: { type: String },
        degree: { type: String },
        influence: { type: String },
      },
    ],

    lunarNodes: {
      northNode: {
        sign: { type: String },
        degree: { type: String },
        house: { type: String },
      },
      southNode: {
        sign: { type: String },
        degree: { type: String },
        house: { type: String },
      },
    },

    interpretation: {
      coreSummary: { type: String },
      ascendantInterpretation: { type: String },
      sunInterpretation: { type: String },
      moonInterpretation: { type: String },
      strengths: [{ type: String }],
      challenges: [{ type: String }],
      narrativeFlow: { type: String },
      futurePrediction: { type: String },
      actionAdvice: { type: String },
      lifePathAdvice: { type: String },
    },

    cosmicInsights: [
      {
        title: { type: String },
        description: { type: String },
        timeAgo: { type: String },
      },
    ],
  },
  { timestamps: true },
);

export const NatalChart = mongoose.model<INatalChart>(
  "NatalChart",
  natalChartSchema,
);
