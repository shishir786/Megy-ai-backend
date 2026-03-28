export interface ITarotCard {
  _id?: string;
  code: string; // SE-00, SE-01, etc.
  name: string; // THE FOOL, THE MAGICIAN, etc.
  suit?: string; // MAJOR_ARCANA, WANDS, CUPS, SWORDS, PENTACLES
  number?: number; // 0-21 for Major, 0-13 for Minor + Court
  coreMeaning: string;
  keyThemes: string[];
  archetypeEnergy: string;
  symbolism: string[];
  foundationalGuidance: string;
  imagePath: string; // Path to card image in public/cards/
  isPremium: boolean; // Some cards require premium
  createdAt?: Date;
  updatedAt?: Date;
}

export interface ITarotReading {
  _id?: string;
  userId: string;
  cards: string[]; // Array of card codes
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
  position?: string; // For spreads like Celtic Cross
  personalMessage: string;
  energeticInsight: string;
  actionGuidance: string;
  hiddenPattern: string;
  keyThemes?: string[];
}

export interface IFreeDraw {
  _id?: string;
  userId: string;
  lastDrawDate: Date;
  cardCode: string; // The card they drew
  cardName: string;
  reading: ICardReading;
  canDrawAgain: boolean;
  nextDrawTime?: Date;
  language?: "English" | "German" | "Slovenian";
  createdAt?: Date;
  updatedAt?: Date;
}
