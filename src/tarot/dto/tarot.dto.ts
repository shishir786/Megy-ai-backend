export class DrawFreeCardDTO {
  userId: string;

  constructor(userId: string) {
    this.userId = userId;
  }
}

export class GetReadingDTO {
  userId: string;
  spreadType:
    | "three_card"
    | "celtic_cross"
    | "relationship_spread"
    | "career_path";
  lifeArea?: string;
  question?: string;

  constructor(
    userId: string,
    spreadType:
      | "three_card"
      | "celtic_cross"
      | "relationship_spread"
      | "career_path",
    lifeArea?: string,
    question?: string,
  ) {
    this.userId = userId;
    this.spreadType = spreadType;
    this.lifeArea = lifeArea;
    this.question = question;
  }
}

export class TarotReadingResponseDTO {
  spreadType: string;
  cards: CardReadingDTO[];
  drawnAt: Date;

  constructor(spreadType: string, cards: CardReadingDTO[], drawnAt: Date) {
    this.spreadType = spreadType;
    this.cards = cards;
    this.drawnAt = drawnAt;
  }
}

export class CardReadingDTO {
  code: string;
  name: string;
  imagePath: string;
  position?: string;
  personalMessage: string;
  energeticInsight: string;
  actionGuidance: string;
  hiddenPattern: string;
  keyThemes: string[];

  constructor(
    code: string,
    name: string,
    imagePath: string,
    personalMessage: string,
    energeticInsight: string,
    actionGuidance: string,
    hiddenPattern: string,
    keyThemes: string[],
    position?: string,
  ) {
    this.code = code;
    this.name = name;
    this.imagePath = imagePath;
    this.position = position;
    this.personalMessage = personalMessage;
    this.energeticInsight = energeticInsight;
    this.actionGuidance = actionGuidance;
    this.hiddenPattern = hiddenPattern;
    this.keyThemes = keyThemes;
  }
}

export class FreeDrawResponseDTO {
  card: CardReadingDTO;
  canDrawAgain: boolean;
  nextDrawTime?: Date;

  constructor(
    card: CardReadingDTO,
    canDrawAgain: boolean,
    nextDrawTime?: Date,
  ) {
    this.card = card;
    this.canDrawAgain = canDrawAgain;
    this.nextDrawTime = nextDrawTime;
  }
}

// FIX: Added SpreadCardDTO to carry full reading content per card in spread responses
export class SpreadCardDTO {
  code: string;
  name: string;
  imagePath: string;
  position: string;
  personalMessage: string;
  energeticInsight: string;
  actionGuidance: string;
  hiddenPattern: string;
  keyThemes: string[];

  constructor(
    code: string,
    name: string,
    imagePath: string,
    position: string,
    personalMessage: string,
    energeticInsight: string,
    actionGuidance: string,
    hiddenPattern: string,
    keyThemes: string[],
  ) {
    this.code = code;
    this.name = name;
    this.imagePath = imagePath;
    this.position = position;
    this.personalMessage = personalMessage;
    this.energeticInsight = energeticInsight;
    this.actionGuidance = actionGuidance;
    this.hiddenPattern = hiddenPattern;
    this.keyThemes = keyThemes;
  }
}

export class SpreadReadingResponseDTO {
  _id: string;
  cards: SpreadCardDTO[]; // FIX: renamed from cardImages, now includes full reading content
  spreadType: string;
  spreadNarrative: string;
  finalPrediction: string;
  finalAdvice: string;
  unifiedInterpretation: string;
  drawnAt: Date;

  constructor(
    _id: string,
    cards: SpreadCardDTO[],
    spreadType: string,
    spreadNarrative: string,
    finalPrediction: string,
    finalAdvice: string,
    unifiedInterpretation: string,
    drawnAt: Date,
  ) {
    this._id = _id;
    this.cards = cards;
    this.spreadType = spreadType;
    this.spreadNarrative = spreadNarrative;
    this.finalPrediction = finalPrediction;
    this.finalAdvice = finalAdvice;
    this.unifiedInterpretation = unifiedInterpretation;
    this.drawnAt = drawnAt;
  }
}
