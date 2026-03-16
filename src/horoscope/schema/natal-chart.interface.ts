import { Document, Types } from "mongoose";

export interface INatalChart extends Document {
  userId: Types.ObjectId;

  birthInfo: {
    name: string;
    gender: string;
    dateOfBirth: string;
    timeOfBirth: string;
    location: string;
    timezone: string;
    coordinates: { latitude: string; longitude: string };
  };

  ascendant: { sign: string; degree: string };
  midheaven: { sign: string; degree: string };

  sunSign: { sign: string; degree: string; house: string };
  moonSign: { sign: string; degree: string; house: string };

  planetaryPositions: Array<{
    planet: string;
    sign: string;
    degree: string;
    house: string;
    retrograde: boolean;
  }>;

  houseCusps: Array<{
    house: number;
    label: string;
    sign: string;
    degree: string;
  }>;

  elements: {
    fire: number;
    earth: number;
    air: number;
    water: number;
  };

  modalities: {
    cardinal: number;
    fixed: number;
    mutable: number;
  };

  majorAspects: Array<{
    planet1: string;
    planet2: string;
    aspect: string;
    degree: string;
    influence: string;
  }>;

  lunarNodes: {
    northNode: { sign: string; degree: string; house: string };
    southNode: { sign: string; degree: string; house: string };
  };

  interpretation: {
    coreSummary: string;
    ascendantInterpretation: string;
    sunInterpretation: string;
    moonInterpretation: string;
    strengths: string[];
    challenges: string[];
    narrativeFlow: string;
    futurePrediction: string;
    actionAdvice: string;
    lifePathAdvice: string;
  };

  cosmicInsights: Array<{
    title: string;
    description: string;
    timeAgo: string;
  }>;

  createdAt: Date;
  updatedAt: Date;
}
