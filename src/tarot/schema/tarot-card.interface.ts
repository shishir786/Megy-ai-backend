export interface ITarotCard {
  _id?: string;
  code: string;
  name: string;
  suit?: string;
  number?: number;
  coreMeaning: string;
  keyThemes: string[];
  archetypeEnergy: string;
  symbolism: string[];
  foundationalGuidance: string;
  imagePath: string;
  isPremium: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface ITarotReading {
  _id?: string;
  userId: string;
  cards: string[];
  spreadType:
    | "free"
    | "three_card"
    | "celtic_cross"
    | "relationship_spread"
    | "career_path";
  readings: ICardReading[];
  spreadNarrative?: string;
  finalPrediction?: string;
  finalAdvice?: string;
  unifiedInterpretation?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface ICardReading {
  cardCode: string;
  cardName: string;
  position?: string;
  personalMessage: string;
  energeticInsight: string;
  actionGuidance: string;
  hiddenPattern: string;
  keyThemes?: string[]; // ← was missing from schema, caused keyThemes to never persist
}

export interface IFreeDraw {
  _id?: string;
  userId: string;
  lastDrawDate: Date;
  cardCode: string;
  cardName: string;
  reading: ICardReading;
  canDrawAgain: boolean;
  nextDrawTime?: Date;
  language?: "English" | "German" | "Slovenian";
  createdAt?: Date;
  updatedAt?: Date;
}
