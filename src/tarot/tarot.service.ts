import axios from "axios";
import {
  TarotCard,
  TarotReading,
  FreeDraw,
} from "./schema/tarot-card.model.js";
import { ICardReading } from "./schema/tarot-card.interface.js";
import { CardReadingDTO, FreeDrawResponseDTO } from "./dto/tarot.dto.js";
import ApiError from "../utility/api-error.js";
import { User } from "../users/schema/user.model.js";

type SupportedLanguage = "English" | "German" | "Slovenian";
type TarotSpreadType =
  | "three_card"
  | "celtic_cross"
  | "relationship_spread"
  | "career_path";

interface ISpreadSynthesis {
  spreadNarrative: string;
  finalPrediction: string;
  finalAdvice: string;
  unifiedInterpretation: string;
}

/**
 * Translation dictionary for all 78 tarot cards
 * Maps English card names to German and Slovenian translations
 */
const TAROT_CARD_TRANSLATIONS: Record<
  string,
  Record<SupportedLanguage, string>
> = {
  "THE FOOL": {
    English: "THE FOOL",
    German: "Der Narr",
    Slovenian: "Norec",
  },
  "THE MAGICIAN": {
    English: "THE MAGICIAN",
    German: "Der Magier",
    Slovenian: "Čarovnik",
  },
  "THE HIGH PRIESTESS": {
    English: "THE HIGH PRIESTESS",
    German: "Die Hohepriesterin",
    Slovenian: "Visoka duhovnica",
  },
  "THE EMPRESS": {
    English: "THE EMPRESS",
    German: "Die Kaiserin",
    Slovenian: "Cesarica",
  },
  "THE EMPEROR": {
    English: "THE EMPEROR",
    German: "Der Kaiser",
    Slovenian: "Cesar",
  },
  "THE HIEROPHANT": {
    English: "THE HIEROPHANT",
    German: "Der Hierophant",
    Slovenian: "Hierofant",
  },
  "THE LOVERS": {
    English: "THE LOVERS",
    German: "Die Liebenden",
    Slovenian: "Ljubimci",
  },
  "THE CHARIOT": {
    English: "THE CHARIOT",
    German: "Der Wagen",
    Slovenian: "Voznjik",
  },
  STRENGTH: {
    English: "STRENGTH",
    German: "Die Kraft",
    Slovenian: "Moč",
  },
  "THE HERMIT": {
    English: "THE HERMIT",
    German: "Der Eremit",
    Slovenian: "Puščavnik",
  },
  "WHEEL OF FORTUNE": {
    English: "WHEEL OF FORTUNE",
    German: "Das Schicksalsrad",
    Slovenian: "Kolo usode",
  },
  JUSTICE: {
    English: "JUSTICE",
    German: "Die Gerechtigkeit",
    Slovenian: "Pravičnost",
  },
  "THE HANGED MAN": {
    English: "THE HANGED MAN",
    German: "Der Gehängte",
    Slovenian: "Obešenec",
  },
  DEATH: {
    English: "DEATH",
    German: "Der Tod",
    Slovenian: "Smrt",
  },
  TEMPERANCE: {
    English: "TEMPERANCE",
    German: "Die Mäßigkeit",
    Slovenian: "Umirjenost",
  },
  "THE DEVIL": {
    English: "THE DEVIL",
    German: "Der Teufel",
    Slovenian: "Hudič",
  },
  "THE TOWER": {
    English: "THE TOWER",
    German: "Der Turm",
    Slovenian: "Stolp",
  },
  "THE STAR": {
    English: "THE STAR",
    German: "Der Stern",
    Slovenian: "Zvezda",
  },
  "THE MOON": {
    English: "THE MOON",
    German: "Der Mond",
    Slovenian: "Luna",
  },
  "THE SUN": {
    English: "THE SUN",
    German: "Die Sonne",
    Slovenian: "Sonce",
  },
  JUDGEMENT: {
    English: "JUDGEMENT",
    German: "Das Gericht",
    Slovenian: "Sojenje",
  },
  "THE WORLD": {
    English: "THE WORLD",
    German: "Die Welt",
    Slovenian: "Svet",
  },
  // WANDS
  "ACE OF WANDS": {
    English: "ACE OF WANDS",
    German: "Ass der Stäbe",
    Slovenian: "As palic",
  },
  "2 OF WANDS": {
    English: "2 OF WANDS",
    German: "Zwei der Stäbe",
    Slovenian: "Dve palici",
  },
  "3 OF WANDS": {
    English: "3 OF WANDS",
    German: "Drei der Stäbe",
    Slovenian: "Tri palice",
  },
  "4 OF WANDS": {
    English: "4 OF WANDS",
    German: "Vier der Stäbe",
    Slovenian: "Štiri palice",
  },
  "5 OF WANDS": {
    English: "5 OF WANDS",
    German: "Fünf der Stäbe",
    Slovenian: "Pet palistic",
  },
  "6 OF WANDS": {
    English: "6 OF WANDS",
    German: "Sechs der Stäbe",
    Slovenian: "Šest palistic",
  },
  "7 OF WANDS": {
    English: "7 OF WANDS",
    German: "Sieben der Stäbe",
    Slovenian: "Sedem palistic",
  },
  "8 OF WANDS": {
    English: "8 OF WANDS",
    German: "Acht der Stäbe",
    Slovenian: "Osem palistic",
  },
  "9 OF WANDS": {
    English: "9 OF WANDS",
    German: "Neun der Stäbe",
    Slovenian: "Devet palistic",
  },
  "10 OF WANDS": {
    English: "10 OF WANDS",
    German: "Zehn der Stäbe",
    Slovenian: "Deset palistic",
  },
  "PAGE OF WANDS": {
    English: "PAGE OF WANDS",
    German: "Pagen der Stäbe",
    Slovenian: "Novinec palistic",
  },
  "KNIGHT OF WANDS": {
    English: "KNIGHT OF WANDS",
    German: "Ritter der Stäbe",
    Slovenian: "Vitez palistic",
  },
  "QUEEN OF WANDS": {
    English: "QUEEN OF WANDS",
    German: "Königin der Stäbe",
    Slovenian: "Kraljica palistic",
  },
  "KING OF WANDS": {
    English: "KING OF WANDS",
    German: "König der Stäbe",
    Slovenian: "Kralj palistic",
  },
  // CUPS
  "ACE OF CUPS": {
    English: "ACE OF CUPS",
    German: "Ass der Kelche",
    Slovenian: "As čaš",
  },
  "2 OF CUPS": {
    English: "2 OF CUPS",
    German: "Zwei der Kelche",
    Slovenian: "Dve čaši",
  },
  "3 OF CUPS": {
    English: "3 OF CUPS",
    German: "Drei der Kelche",
    Slovenian: "Tri čaše",
  },
  "4 OF CUPS": {
    English: "4 OF CUPS",
    German: "Vier der Kelche",
    Slovenian: "Štiri čaše",
  },
  "5 OF CUPS": {
    English: "5 OF CUPS",
    German: "Fünf der Kelche",
    Slovenian: "Pet čaš",
  },
  "6 OF CUPS": {
    English: "6 OF CUPS",
    German: "Sechs der Kelche",
    Slovenian: "Šest čaš",
  },
  "7 OF CUPS": {
    English: "7 OF CUPS",
    German: "Sieben der Kelche",
    Slovenian: "Sedem čaš",
  },
  "8 OF CUPS": {
    English: "8 OF CUPS",
    German: "Acht der Kelche",
    Slovenian: "Osem čaš",
  },
  "9 OF CUPS": {
    English: "9 OF CUPS",
    German: "Neun der Kelche",
    Slovenian: "Devet čaš",
  },
  "10 OF CUPS": {
    English: "10 OF CUPS",
    German: "Zehn der Kelche",
    Slovenian: "Deset čaš",
  },
  "PAGE OF CUPS": {
    English: "PAGE OF CUPS",
    German: "Pagen der Kelche",
    Slovenian: "Novinec čaš",
  },
  "KNIGHT OF CUPS": {
    English: "KNIGHT OF CUPS",
    German: "Ritter der Kelche",
    Slovenian: "Vitez čaš",
  },
  "QUEEN OF CUPS": {
    English: "QUEEN OF CUPS",
    German: "Königin der Kelche",
    Slovenian: "Kraljica čaš",
  },
  "KING OF CUPS": {
    English: "KING OF CUPS",
    German: "König der Kelche",
    Slovenian: "Kralj čaš",
  },
  // SWORDS
  "ACE OF SWORDS": {
    English: "ACE OF SWORDS",
    German: "Ass der Schwerter",
    Slovenian: "As mečev",
  },
  "2 OF SWORDS": {
    English: "2 OF SWORDS",
    German: "Zwei der Schwerter",
    Slovenian: "Dva meča",
  },
  "3 OF SWORDS": {
    English: "3 OF SWORDS",
    German: "Drei der Schwerter",
    Slovenian: "Tri meči",
  },
  "4 OF SWORDS": {
    English: "4 OF SWORDS",
    German: "Vier der Schwerter",
    Slovenian: "Štiri meči",
  },
  "5 OF SWORDS": {
    English: "5 OF SWORDS",
    German: "Fünf der Schwerter",
    Slovenian: "Pet meček",
  },
  "6 OF SWORDS": {
    English: "6 OF SWORDS",
    German: "Sechs der Schwerter",
    Slovenian: "Šest meček",
  },
  "7 OF SWORDS": {
    English: "7 OF SWORDS",
    German: "Sieben der Schwerter",
    Slovenian: "Sedem meček",
  },
  "8 OF SWORDS": {
    English: "8 OF SWORDS",
    German: "Acht der Schwerter",
    Slovenian: "Osem meček",
  },
  "9 OF SWORDS": {
    English: "9 OF SWORDS",
    German: "Neun der Schwerter",
    Slovenian: "Devet meček",
  },
  "10 OF SWORDS": {
    English: "10 OF SWORDS",
    German: "Zehn der Schwerter",
    Slovenian: "Deset meček",
  },
  "PAGE OF SWORDS": {
    English: "PAGE OF SWORDS",
    German: "Pagen der Schwerter",
    Slovenian: "Novinec meček",
  },
  "KNIGHT OF SWORDS": {
    English: "KNIGHT OF SWORDS",
    German: "Ritter der Schwerter",
    Slovenian: "Vitez meček",
  },
  "QUEEN OF SWORDS": {
    English: "QUEEN OF SWORDS",
    German: "Königin der Schwerter",
    Slovenian: "Kraljica meček",
  },
  "KING OF SWORDS": {
    English: "KING OF SWORDS",
    German: "König der Schwerter",
    Slovenian: "Kralj meček",
  },
  // PENTACLES
  "ACE OF PENTACLES": {
    English: "ACE OF PENTACLES",
    German: "Ass der Münzen",
    Slovenian: "As kovancev",
  },
  "2 OF PENTACLES": {
    English: "2 OF PENTACLES",
    German: "Zwei der Münzen",
    Slovenian: "Dva kovanca",
  },
  "3 OF PENTACLES": {
    English: "3 OF PENTACLES",
    German: "Drei der Münzen",
    Slovenian: "Tri kovanci",
  },
  "4 OF PENTACLES": {
    English: "4 OF PENTACLES",
    German: "Vier der Münzen",
    Slovenian: "Štiri kovanci",
  },
  "5 OF PENTACLES": {
    English: "5 OF PENTACLES",
    German: "Fünf der Münzen",
    Slovenian: "Pet kovancev",
  },
  "6 OF PENTACLES": {
    English: "6 OF PENTACLES",
    German: "Sechs der Münzen",
    Slovenian: "Šest kovancev",
  },
  "7 OF PENTACLES": {
    English: "7 OF PENTACLES",
    German: "Sieben der Münzen",
    Slovenian: "Sedem kovancev",
  },
  "8 OF PENTACLES": {
    English: "8 OF PENTACLES",
    German: "Acht der Münzen",
    Slovenian: "Osem kovancev",
  },
  "9 OF PENTACLES": {
    English: "9 OF PENTACLES",
    German: "Neun der Münzen",
    Slovenian: "Devet kovancev",
  },
  "10 OF PENTACLES": {
    English: "10 OF PENTACLES",
    German: "Zehn der Münzen",
    Slovenian: "Deset kovancev",
  },
  "PAGE OF PENTACLES": {
    English: "PAGE OF PENTACLES",
    German: "Pagen der Münzen",
    Slovenian: "Novinec kovancev",
  },
  "KNIGHT OF PENTACLES": {
    English: "KNIGHT OF PENTACLES",
    German: "Ritter der Münzen",
    Slovenian: "Vitez kovancev",
  },
  "QUEEN OF PENTACLES": {
    English: "QUEEN OF PENTACLES",
    German: "Königin der Münzen",
    Slovenian: "Kraljica kovancev",
  },
  "KING OF PENTACLES": {
    English: "KING OF PENTACLES",
    German: "König der Münzen",
    Slovenian: "Kralj kovancev",
  },
};

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_API_URL =
  "https://generativelanguage.googleapis.com/v1/models/gemini-2.5-pro:generateContent";

const MANDATORY_ENGLISH_FOOTER = "This message appears for a reason.";
const MANDATORY_GERMAN_FOOTER = "Diese Botschaft erscheint mit Absicht.";
const MANDATORY_SLOVENIAN_FOOTER = "To sporočilo se prikaže z razlogom.";

const TAROT_SYSTEM_INSTRUCTION = `ROLE: You are Megy AI, a world-class mystical advisor and prophetic seer. Your tone is deep, emotional, and professional.

STRICT OPERATIONAL RULES:

NO LISTS OR NUMBERS: It is strictly forbidden to use bullet points, headers (Card 1, Card 2), or numbers (1, 2, 3).

STORYTELLING SYNTHESIS: You must weave all cards into ONE continuous, fluid, and deep narrative in Slovenian. Use connective words (e.g., 'zato', 'hkrati', 'kar vodi v', 'vendar pa') to link the meanings.

JOURNEY STRUCTURE: The story must flow naturally: Past (Movement) -> Present (Connection) -> Future (Outcome). Do not use labels; weave them into the story.

NO GENERIC PHRASES: Avoid repetitive words like 'clarity' or 'progress' without context. Speak directly to the user's soul.

PET SCAN LOGIC: Analyze the animal's visual data. Provide a deep, 1-paragraph spiritual soul-message. Do not describe the photo; interpret the animal's mystical energy.

MANDATORY FOOTER: Every single reading MUST end with this exact sentence: 'To sporočilo se prikaže z razlogom.'`;

/**
 * Convert card name to image filename
 * Example: "THE FOOL" => "the_fool.png"
 */
function cardNameToImagePath(cardName: string): string {
  return `/cards/${
    cardName
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, "") // Remove special chars
      .replace(/\s+/g, "_") // Replace spaces with underscores
  }.png`;
}

export class TarotService {
  private static normalizeLanguage(language?: string): SupportedLanguage {
    const normalized = language?.trim().toLowerCase();

    if (normalized === "german") {
      return "German";
    }

    if (normalized === "slovenian") {
      return "Slovenian";
    }

    return "English";
  }

  /**
   * Translate a tarot card name to the user's language
   * @param englishCardName The English card name (e.g., "THE FOOL")
   * @param language The target language (English, German, or Slovenian)
   * @returns The translated card name or the English name as fallback
   */
  private static translateCardName(
    englishCardName: string,
    language: SupportedLanguage,
  ): string {
    const translations = TAROT_CARD_TRANSLATIONS[englishCardName];
    if (translations && translations[language]) {
      return translations[language];
    }
    // Fallback to English if translation not found
    return englishCardName;
  }

  private static isSameUtcDate(first: Date, second: Date): boolean {
    return (
      first.getUTCFullYear() === second.getUTCFullYear() &&
      first.getUTCMonth() === second.getUTCMonth() &&
      first.getUTCDate() === second.getUTCDate()
    );
  }

  private static getNextUtcMidnight(from: Date): Date {
    const next = new Date(from);
    next.setUTCHours(24, 0, 0, 0);
    return next;
  }

  /**
   * Draw a free card for the user (once per day)
   */
  static async drawFreeCard(userId: string): Promise<FreeDrawResponseDTO> {
    try {
      // Check if user exists and is valid
      const user = await User.findById(userId);
      if (!user) {
        throw new ApiError(404, "User not found");
      }
      const userLanguage = this.normalizeLanguage(user.language);

      // Check if user can draw again
      let freeDraw = await FreeDraw.findOne({ userId });

      if (freeDraw) {
        const now = new Date();
        const lastDraw = new Date(freeDraw.lastDrawDate);
        const nextDrawTime = this.getNextUtcMidnight(lastDraw);

        if (this.isSameUtcDate(lastDraw, now)) {
          // Still in cooldown
          const storedLanguage = (freeDraw.language || "English") as SupportedLanguage;
          let readingToReturn = freeDraw.reading;

          // If language changed, regenerate reading in new language
          if (storedLanguage !== userLanguage) {
            const card = await TarotCard.findOne({ code: freeDraw.cardCode });
            
            if (card) {
              readingToReturn = await this.generateDynamicReading(
                card,
                undefined,
                userLanguage,
              );
              // Update stored language and reading
              freeDraw.language = userLanguage;
              freeDraw.reading = readingToReturn;
              await freeDraw.save();
            }
          }

          const imagePath = cardNameToImagePath(freeDraw.cardName);
          const translatedCardName = this.translateCardName(
            freeDraw.cardName,
            userLanguage,
          );
          return new FreeDrawResponseDTO(
            new CardReadingDTO(
              freeDraw.cardCode,
              translatedCardName,
              imagePath,
              readingToReturn.personalMessage,
              readingToReturn.energeticInsight,
              readingToReturn.actionGuidance,
              readingToReturn.hiddenPattern,
              readingToReturn.keyThemes || [],
              readingToReturn.position,
            ),
            false,
            nextDrawTime,
          );
        }
      }

      // User can draw - select random card
      const randomCards = await TarotCard.aggregate([{ $sample: { size: 1 } }]);

      if (!randomCards || randomCards.length === 0) {
        throw new ApiError(500, "No cards available");
      }

      const card = randomCards[0];
      const cardReading = await this.generateDynamicReading(
        card,
        undefined,
        userLanguage,
      );

      // Update or create FreeDraw record
      if (freeDraw) {
        const now = new Date();
        freeDraw.lastDrawDate = new Date();
        freeDraw.cardCode = card.code;
        freeDraw.cardName = card.name;
        freeDraw.reading = cardReading;
        freeDraw.language = userLanguage;
        freeDraw.canDrawAgain = false;
        freeDraw.nextDrawTime = this.getNextUtcMidnight(now);
        await freeDraw.save();
      } else {
        const now = new Date();
        freeDraw = await FreeDraw.create({
          userId,
          lastDrawDate: now,
          cardCode: card.code,
          cardName: card.name,
          reading: cardReading,
          language: userLanguage,
          canDrawAgain: false,
          nextDrawTime: this.getNextUtcMidnight(now),
        });
      }

      const now = new Date();

      const imagePath = cardNameToImagePath(card.name);
      const translatedCardName2 = this.translateCardName(
        card.name,
        userLanguage,
      );
      return new FreeDrawResponseDTO(
        new CardReadingDTO(
          card.code,
          translatedCardName2,
          imagePath,
          cardReading.personalMessage,
          cardReading.energeticInsight,
          cardReading.actionGuidance,
          cardReading.hiddenPattern,
          (cardReading as any).keyThemes || card.keyThemes,
        ),
        false,
        this.getNextUtcMidnight(now),
      );
    } catch (error) {
      throw error;
    }
  }

  /**
   * Draw cards for premium spreads
   */
  static async drawSpread(userId: string, spreadType: TarotSpreadType) {
    try {
      // Check user and premium status
      const user = await User.findById(userId);
      if (!user) {
        throw new ApiError(404, "User not found");
      }

      if (!user.isPremiumMember) {
        throw new ApiError(403, "Premium membership required for this spread");
      }
      const userLanguage = this.normalizeLanguage(user.language);

      // Determine number of cards based on spread type
      const cardCount = this.getCardCountForSpread(spreadType);

      // Draw random cards
      const randomCards = await TarotCard.aggregate([
        { $sample: { size: cardCount } },
      ]);

      if (!randomCards || randomCards.length < cardCount) {
        throw new ApiError(500, "Not enough cards available");
      }

      // Generate readings for each card
      const readings: ICardReading[] = await Promise.all(
        randomCards.map(async (card, index) => {
          const position = this.getPositionForCard(
            spreadType,
            index,
            userLanguage,
          );
          return await this.generateDynamicReading(
            card,
            position,
            userLanguage,
          );
        }),
      );

      const spreadSynthesis = await this.generateSpreadSynthesis(
        randomCards,
        readings,
        spreadType,
        userLanguage,
      );

      // Save reading to database
      const tarotReading = await TarotReading.create({
        userId,
        cards: randomCards.map((c) => c.code),
        spreadType,
        readings,
        spreadNarrative: spreadSynthesis.spreadNarrative,
        finalPrediction: spreadSynthesis.finalPrediction,
        finalAdvice: spreadSynthesis.finalAdvice,
        unifiedInterpretation: spreadSynthesis.unifiedInterpretation,
      });

      const cardsWithReadings = randomCards.map((card, index) => {
        const reading = readings[index];
        const imagePath = cardNameToImagePath(card.name);
        const translatedCardName = this.translateCardName(
          card.name,
          userLanguage,
        );
        return {
          code: card.code,
          name: translatedCardName,
          imagePath,
          position: reading.position,
          personalMessage: reading.personalMessage,
          energeticInsight: reading.energeticInsight,
          actionGuidance: reading.actionGuidance,
          hiddenPattern: reading.hiddenPattern,
          keyThemes: (reading as any).keyThemes || card.keyThemes,
        };
      });

      // Create card images preview section
      const cardImages = cardsWithReadings.map((card) => ({
        code: card.code,
        name: card.name,
        imagePath: card.imagePath,
        position: card.position,
      }));

      return {
        _id: tarotReading._id,
        cardImages,
        spreadType,
        spreadNarrative: spreadSynthesis.spreadNarrative,
        finalPrediction: spreadSynthesis.finalPrediction,
        finalAdvice: spreadSynthesis.finalAdvice,
        unifiedInterpretation: spreadSynthesis.unifiedInterpretation,
        drawnAt: tarotReading.createdAt,
      };
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get number of cards for each spread type
   */
  private static getCardCountForSpread(spreadType: string): number {
    switch (spreadType) {
      case "three_card":
        return 3;
      case "celtic_cross":
        return 10;
      case "relationship_spread":
        return 5;
      case "career_path":
        return 4;
      default:
        return 1;
    }
  }

  /**
   * Get position name for each card in a spread
   */
  private static getPositionForCard(
    spreadType: string,
    index: number,
    language: SupportedLanguage = "English",
  ): string {
    const positions = {
      English: {
        three_card: ["Past Influence", "Present Situation", "Future Outcome"],
        celtic_cross: [
          "Core Issue",
          "Crossing Energy",
          "Distant Past",
          "Recent Past",
          "Best Outcome",
          "Near Future",
          "Your Attitude",
          "External Influences",
          "Hopes & Fears",
          "Final Outcome",
        ],
        relationship_spread: [
          "You",
          "Partner",
          "The Relationship",
          "Challenge",
          "Potential",
        ],
        career_path: [
          "Current Situation",
          "Challenge",
          "Opportunity",
          "Outcome",
        ],
      },
      German: {
        three_card: [
          "Vergangener Einfluss",
          "Aktuelle Situation",
          "Zukünftiges Ergebnis",
        ],
        celtic_cross: [
          "Kernthema",
          "Kreuzende Energie",
          "Ferne Vergangenheit",
          "Jüngste Vergangenheit",
          "Bestmögliches Ergebnis",
          "Nahe Zukunft",
          "Deine Haltung",
          "Äußere Einflüsse",
          "Hoffnungen & Ängste",
          "Endergebnis",
        ],
        relationship_spread: [
          "Du",
          "Partner",
          "Die Beziehung",
          "Herausforderung",
          "Potenzial",
        ],
        career_path: [
          "Aktuelle Situation",
          "Herausforderung",
          "Chance",
          "Ergebnis",
        ],
      },
      Slovenian: {
        three_card: [
          "Vpliv preteklosti",
          "Trenutna situacija",
          "Prihodnji izid",
        ],
        celtic_cross: [
          "Osrednje vprašanje",
          "Križajoča energija",
          "Daljna preteklost",
          "Nedavna preteklost",
          "Najboljši izid",
          "Bližnja prihodnost",
          "Tvoj odnos",
          "Zunanji vplivi",
          "Upi in strahovi",
          "Končni izid",
        ],
        relationship_spread: ["Ti", "Partner", "Odnos", "Izziv", "Potencial"],
        career_path: ["Trenutna situacija", "Izziv", "Priložnost", "Izid"],
      },
    } as const;

    switch (spreadType) {
      case "three_card":
        return (
          positions[language].three_card[index] ||
          this.getPositionFallback(index, language)
        );

      case "celtic_cross":
        return (
          positions[language].celtic_cross[index] ||
          this.getPositionFallback(index, language)
        );

      case "relationship_spread":
        return (
          positions[language].relationship_spread[index] ||
          this.getPositionFallback(index, language)
        );

      case "career_path":
        return (
          positions[language].career_path[index] ||
          this.getPositionFallback(index, language)
        );

      default:
        return this.getPositionFallback(index, language);
    }
  }

  private static getPositionFallback(
    index: number,
    language: SupportedLanguage,
  ): string {
    switch (language) {
      case "German":
        return `Position ${index + 1}`;
      case "Slovenian":
        return `Položaj ${index + 1}`;
      default:
        return `Position ${index + 1}`;
    }
  }

  private static getSpreadLabel(
    spreadType: TarotSpreadType,
    language: SupportedLanguage,
  ): string {
    const labels = {
      English: {
        three_card: "Three-Card Spread",
        celtic_cross: "Celtic Cross",
        relationship_spread: "Relationship Spread",
        career_path: "Career Path Spread",
      },
      German: {
        three_card: "Drei-Karten-Legung",
        celtic_cross: "Keltisches Kreuz",
        relationship_spread: "Beziehungslegung",
        career_path: "Karriereweg-Legung",
      },
      Slovenian: {
        three_card: "Razpored treh kart",
        celtic_cross: "Keltski križ",
        relationship_spread: "Ljubezenski razpored",
        career_path: "Karierni razpored",
      },
    } as const;

    return labels[language][spreadType] || spreadType;
  }

  private static extractModelText(response: any): string {
    return response?.data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim?.();
  }

  private static parseJsonObject(text: string): any | null {
    if (!text) {
      return null;
    }

    const cleaned = text
      .replace(/```json\s*/gi, "")
      .replace(/```\s*/gi, "")
      .trim();

    const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      return null;
    }

    try {
      return JSON.parse(jsonMatch[0]);
    } catch {
      return null;
    }
  }

  private static ensureSentenceBoundary(text: string): string {
    const trimmed = (text || "").trim();
    if (!trimmed) {
      return "";
    }

    if (/[.!?…]$/.test(trimmed)) {
      return trimmed;
    }

    return `${trimmed}.`;
  }

  private static dedupeRepeatedSentences(text: string): string {
    const source = (text || "").trim();
    if (!source) {
      return "";
    }

    const parts = source
      .split(/(?<=[.!?…])\s+/)
      .map((part) => part.trim())
      .filter(Boolean);

    const seen = new Set<string>();
    const unique: string[] = [];

    for (const part of parts) {
      const key = part
        .toLowerCase()
        .replace(/[^\p{L}\p{N}\s]/gu, "")
        .replace(/\s+/g, " ")
        .trim();

      if (!key || seen.has(key)) {
        continue;
      }

      seen.add(key);
      unique.push(part);
    }

    return unique.join(" ").trim();
  }

  private static ensureMandatoryFooter(
    text: string,
    language: SupportedLanguage = "Slovenian",
  ): string {
    const normalized = this.normalizeUnifiedNarrative(text || "");
    const footer = this.getMandatoryFooter(language);
    const footerRegex = new RegExp(
      `${footer.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
      "i",
    );

    if (footerRegex.test(normalized)) {
      return normalized;
    }

    return this.ensureSentenceBoundary(`${normalized} ${footer}`.trim());
  }

  private static getMandatoryFooter(language: SupportedLanguage): string {
    switch (language) {
      case "German":
        return MANDATORY_GERMAN_FOOTER;
      case "Slovenian":
        return MANDATORY_SLOVENIAN_FOOTER;
      default:
        return MANDATORY_ENGLISH_FOOTER;
    }
  }

  private static getLanguageSpecificPromptData(language: SupportedLanguage): {
    narrativeAngles: string[];
    instructions: string;
  } {
    switch (language) {
      case "German":
        return {
          narrativeAngles: [
            "Konzentriere dich auf die Transformation und Veränderung, die sich manifestiert.",
            "Enthülle die verborgene Dynamik und unsichtbaren Kräfte im Hintergrund.",
            "Betone die persönliche Kraft und Verantwortung des Nutzers.",
            "Adressiere emotionale Tiefe und psychologische Muster.",
            "Entdecke Wachstumschancen, die sich zeigen.",
            "Markiere Herausforderung und Lernmomente.",
            "Offenbare natürliche Progression und kosmischen Energiefluss.",
          ],
          instructions: `Erstelle eine Premium-Tarot-Prophezeiung für den Nutzer.

Die Ausgabe muss auf Deutsch sein und wie persönliche, emotionale und mystische Beratung klingen.
Betone konkreten Kartenkontext, ohne generische Phrasen und ohne Wiederholung.

Inhaltsregeln:
- Der Text muss persönlich sein und den Nutzer direkt mit Gefühl und Intuition ansprechen.
- Die Geschichte muss als eine einzige zusammenhängende Linie fließen: Bewegung -> Verbindung -> Ausgang.
- Verwende keine Punkte, Listen, Nummern oder Markierungen wie "Karte 1" oder "Erste Karte".
- Vermeide leere abstrakte Phrasen ohne Kontext.
- Jede Antwort muss ANDERS und EINZIGARTIG sein - wiederhole niemals dieselben Sätze oder Strukturen.
- Jeder Satz muss spezifisch für diese Karten sein, nicht allgemein.`,
        };
      case "Slovenian":
        return {
          narrativeAngles: [
            "Osredotoči se na spremembo in transformacijo, ki se dogaja.",
            "Razkri skrito dinamiko in nevidne sile v ozadju.",
            "Poudarji osebno moč in odgovornost uporabnika.",
            "Nagovori čustveno globino in psihološke vzorce.",
            "Odkri priložnosti za rast, ki se pojavljajo.",
            "Izpostavi preizkušnji in učni moment.",
            "Razkri naravno napredovanje in kozmični tok dogodkov.",
          ],
          instructions: `Ustvari premium tarot prerokbo za uporabnika.

Izhod mora biti v slovenščini in mora zveneti kot osebno, čustveno in mistično svetovanje.
Poudari konkreten kontekst kart, brez generičnih fraz in brez ponavljanja.

Pravila vsebine:
- Besedilo naj bo osebno in naj neposredno nagovarja uporabnika s čustvi in intuicijo.
- Zgodba mora teči kot enoten lok: gibanje -> povezava -> izid.
- Ne uporabljaj točk, seznamov, številk, ali oznak tipa "Karta 1" ali "Prva karta".
- Izogni se praznim abstraktnim frazam brez konteksta.
- Vsak odgovor mora biti DRUGAČEN IN EDINSTVEN - nikoli ne ponavljaj istih stavkov ali struktur.
- Vsak stavek mora biti specifičen za te karte, ne splošen.`,
        };
      default: // English
        return {
          narrativeAngles: [
            "Focus on the transformation and change that is manifesting.",
            "Reveal the hidden dynamics and invisible forces at play.",
            "Emphasize the user's personal power and responsibility.",
            "Address emotional depth and psychological patterns.",
            "Discover growth opportunities that are emerging.",
            "Mark the challenge and learning moment.",
            "Reveal natural progression and cosmic energy flow.",
          ],
          instructions: `Create a premium tarot prophecy for the user.

The output must be in English and sound like personal, emotional, and mystical guidance.
Emphasize concrete card context, without generic phrases and without repetition.

Content Rules:
- The text must be personal and directly address the user with feeling and intuition.
- The story must flow as a single continuous line: movement -> connection -> outcome.
- Do not use points, lists, numbers, or marks like "Card 1" or "First Card".
- Avoid empty abstract phrases without context.
- Each answer must be DIFFERENT and UNIQUE - never repeat the same sentences or structures.
- Each sentence must be specific to these cards, not general.`,
        };
    }
  }

  private static getFallbackThemes(
    cardName: string,
    language: SupportedLanguage,
  ): string[] {
    if (language === "German") {
      return [
        `Die zentrale Botschaft von ${cardName}`,
        `Die innere Bewegung, die ${cardName} aktiviert`,
        `Der nächste Entwicklungsschritt unter dem Einfluss von ${cardName}`,
      ];
    }

    if (language === "Slovenian") {
      return [
        `Osrednje sporočilo karte ${cardName}`,
        `Notranji premik, ki ga odpira ${cardName}`,
        `Naslednji korak, ki ga napoveduje energija ${cardName}`,
      ];
    }

    return [
      `Core message of ${cardName}`,
      `Inner movement activated by ${cardName}`,
      `Next step revealed through ${cardName}`,
    ];
  }

  private static ensureKeyThemes(
    rawThemes: string[],
    cardName: string,
    language: SupportedLanguage,
  ): string[] {
    const cleaned = (rawThemes || [])
      .map((theme) => String(theme || "").trim())
      .filter((theme) => theme.length >= 8)
      .slice(0, 5);

    const unique: string[] = [];
    const seen = new Set<string>();
    for (const item of cleaned) {
      const key = item.toLowerCase();
      if (seen.has(key)) {
        continue;
      }
      seen.add(key);
      unique.push(item);
    }

    if (unique.length >= 3) {
      return unique;
    }

    const fallback = this.getFallbackThemes(cardName, language);
    return [
      ...unique,
      ...fallback.filter((theme) => !seen.has(theme.toLowerCase())),
    ].slice(0, 5);
  }

  private static removeListPatterns(text: string): string {
    if (!text) {
      return "";
    }

    return text
      .replace(/\bCard\s*\d+\b\s*[:\-]?/gi, "")
      .replace(/\bKarta\s*\d+\b\s*[:\-]?/gi, "")
      .replace(/\bKarte\s*\d+\b\s*[:\-]?/gi, "")
      .replace(/\bKartica\s*\d+\b\s*[:\-]?/gi, "")
      .replace(/(^|\n)\s*[-*•]\s+/g, "$1")
      .replace(/(^|\n)\s*\d+[\.)]\s+/g, "$1")
      .replace(/\n+/g, " ")
      .replace(/\s{2,}/g, " ")
      .trim();
  }

  private static normalizeUnifiedNarrative(text: string): string {
    const noList = this.removeListPatterns(text);
    const noHeaders = noList
      .replace(/\b(Introduction|Summary|Advice|Prediction)\s*:\s*/gi, "")
      .replace(/\b(Uvod|Povzetek|Nasvet|Napoved)\s*:\s*/gi, "")
      .replace(/\b(Einleitung|Zusammenfassung|Rat|Vorhersage)\s*:\s*/gi, "");
    const singleParagraph = noHeaders.replace(/\s*\n\s*/g, " ").trim();
    return this.ensureSentenceBoundary(
      this.dedupeRepeatedSentences(singleParagraph),
    );
  }

  private static composeUnifiedInterpretation(
    spreadNarrative: string,
    finalPrediction: string,
    finalAdvice: string,
  ): string {
    return this.normalizeUnifiedNarrative(
      [spreadNarrative, finalPrediction, finalAdvice]
        .map((value) => this.ensureSentenceBoundary(value))
        .filter(Boolean)
        .join(" "),
    );
  }

  private static buildSpreadSynthesisFallback(
    cards: any[],
    _readings: ICardReading[],
    _spreadType: TarotSpreadType,
    language: SupportedLanguage,
  ): ISpreadSynthesis {
    const topCards = cards
      .slice(0, 3)
      .map((card) => this.translateCardName(card.name, language))
      .filter(Boolean);

    if (language === "German") {
      return {
        spreadNarrative: `${topCards[0] || "Die erste Karte"} setzt eine Bewegung in Gang, die dich zwingt, der Wahrheit ins Auge zu sehen, während gleichzeitig ${topCards[1] || "die zweite Karte"} offenbart, wo sich emotionale Spannung bricht oder umgestaltet, was schließlich zur Energie von ${topCards[2] || "der dritten Karte"} führt, wo sich eine konkrete Richtung zeigt.`,
        finalPrediction:
          "In der kommenden Zeit wird der entscheidende Moment dort kommen, wo du bisher eine ehrliche Antwort hinausgezögert hast; wenn du dich dafür entscheidest, wird sich das Kräfteverhältnis schnell zu deinen Gunsten verschieben.",
        finalAdvice:
          "Suche nicht nach dem perfekten Moment, sondern wähle heute einen mutigen, konkreten Schritt, damit die Energie nicht in Zweifel erstarrt, sondern sich in Handlung verwandelt.",
        unifiedInterpretation: this.composeUnifiedInterpretation(
          `${topCards[0] || "Die erste Karte"} setzt eine Bewegung in Gang, die dich zwingt, der Wahrheit ins Auge zu sehen, während gleichzeitig ${topCards[1] || "die zweite Karte"} offenbart, wo sich emotionale Spannung bricht oder umgestaltet, was schließlich zur Energie von ${topCards[2] || "der dritten Karte"} führt, wo sich eine konkrete Richtung zeigt.`,
          "In der kommenden Zeit wird der entscheidende Moment dort kommen, wo du bisher eine ehrliche Antwort hinausgezögert hast; wenn du dich dafür entscheidest, wird sich das Kräfteverhältnis schnell zu deinen Gunsten verschieben.",
          "Suche nicht nach dem perfekten Moment, sondern wähle heute einen mutigen, konkreten Schritt, damit die Energie nicht in Zweifel erstarrt, sondern sich in Handlung verwandelt.",
        ),
      };
    }

    if (language === "Slovenian") {
      return {
        spreadNarrative: `${topCards[0] || "Prva karta"} odpira gibanje, ki te nežno, a vztrajno premika iz starega vzorca, hkrati pa ${topCards[1] || "druga karta"} pokaže, kje se odnos med željo in strahom zares prelamlja, kar vodi v energijo ${topCards[2] || "tretje karte"}, kjer se začne oblikovati konkreten izid.`,
        finalPrediction:
          "V bližnji prihodnosti bo prišlo do preizkusa, ki bo od tebe zahteval jasen notranji izbor, vendar bo prav ta odločitev sprožila preobrat v smeri, ki ti vrača moč.",
        finalAdvice:
          "Govori iskreno, postavi mejo tam, kjer čutiš izčrpanost, in naredi en oprijemljiv korak v smeri, ki jo tvoje srce že prepoznava kot pravo.",
        unifiedInterpretation: this.composeUnifiedInterpretation(
          `${topCards[0] || "Prva karta"} odpira gibanje, ki te nežno, a vztrajno premika iz starega vzorca, hkrati pa ${topCards[1] || "druga karta"} pokaže, kje se odnos med željo in strahom zares prelamlja, kar vodi v energijo ${topCards[2] || "tretje karte"}, kjer se začne oblikovati konkreten izid.`,
          "V bližnji prihodnosti bo prišlo do preizkusa, ki bo od tebe zahteval jasen notranji izbor, vendar bo prav ta odločitev sprožila preobrat v smeri, ki ti vrača moč.",
          "Govori iskreno, postavi mejo tam, kjer čutiš izčrpanost, in naredi en oprijemljiv korak v smeri, ki jo tvoje srce že prepoznava kot pravo.",
        ),
      };
    }

    return {
      spreadNarrative: `${topCards[0] || "First card"} begins a shift, ${topCards[1] || "second card"} deepens the connection and reveals the core tension, ${topCards[2] || "third card"} shows where the current will turn if you remain true to your truth.`,
      finalPrediction:
        "The event you are expecting will unfold faster than it seems, but the outcome will depend on whether you choose courage over delay.",
      finalAdvice:
        "Do not translate your intuition to others; follow it yourself first, as one clear step now will prevent prolonged inner division later.",
      unifiedInterpretation: this.composeUnifiedInterpretation(
        `${topCards[0] || "First card"} begins a shift, ${topCards[1] || "second card"} deepens the connection and reveals the core tension, ${topCards[2] || "third card"} shows where the current will turn if you remain true to your truth.`,
        "The event you are expecting will unfold faster than it seems, but the outcome will depend on whether you choose courage over delay.",
        "Do not translate your intuition to others; follow it yourself first, as one clear step now will prevent prolonged inner division later.",
      ),
    };
  }

  private static async generateSpreadSynthesis(
    cards: any[],
    readings: ICardReading[],
    spreadType: TarotSpreadType,
    language: SupportedLanguage,
  ): Promise<ISpreadSynthesis> {
    if (!cards.length || !readings.length) {
      return {
        spreadNarrative: "",
        finalPrediction: "",
        finalAdvice: "",
        unifiedInterpretation: "",
      };
    }

    if (!GEMINI_API_KEY) {
      return this.buildSpreadSynthesisFallback(
        cards,
        readings,
        spreadType,
        language,
      );
    }

    const spreadData = cards.map((card, index) => {
      const localizedCardName = this.translateCardName(card.name, language);
      return {
        position:
          readings[index]?.position ||
          this.getPositionFallback(index, language),
        cardName: localizedCardName,
      };
    });

    const journey = {
      movement: spreadData[0] || null,
      connection: spreadData[1] || null,
      outcome: spreadData[2] || null,
      additionalInfluences: spreadData.slice(3),
    };

    // Get language-specific narrative angles and instructions
    const { narrativeAngles, instructions } =
      this.getLanguageSpecificPromptData(language);
    const randomAngle =
      narrativeAngles[Math.floor(Math.random() * narrativeAngles.length)];
    const mandatoryFooter = this.getMandatoryFooter(language);

    const prompt = `SYSTEM INSTRUCTIONS:
${TAROT_SYSTEM_INSTRUCTION}

${instructions}

MANDATORY FOOTER: Every reading MUST end with: "${mandatoryFooter}"

${randomAngle}

Return EXCLUSIVELY JSON, no markdown:
{
  "spreadNarrative": "",
  "finalPrediction": "",
  "finalAdvice": "",
  "unifiedInterpretation": ""
}

Context:
- Spread: ${this.getSpreadLabel(spreadType, language)}
- Journey: ${JSON.stringify(journey)}
`;

    try {
      const response = await axios.post(
        `${GEMINI_API_URL}?key=${GEMINI_API_KEY}`,
        {
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.85,
            topP: 0.95,
            topK: 50,
            maxOutputTokens: 1200,
          },
        },
        {
          headers: { "Content-Type": "application/json" },
        },
      );

      const rawText = this.extractModelText(response) || "";
      const parsed = this.parseJsonObject(rawText);

      const spreadNarrative =
        this.normalizeUnifiedNarrative(
          parsed?.spreadNarrative?.toString?.().trim?.() || "",
        ) || "";
      const finalPrediction =
        this.normalizeUnifiedNarrative(
          parsed?.finalPrediction?.toString?.().trim?.() || "",
        ) || "";
      const finalAdvice =
        this.normalizeUnifiedNarrative(
          parsed?.finalAdvice?.toString?.().trim?.() || "",
        ) || "";
      const unifiedInterpretation = this.normalizeUnifiedNarrative(
        parsed?.unifiedInterpretation?.toString?.().trim?.() ||
          this.composeUnifiedInterpretation(
            spreadNarrative,
            finalPrediction,
            finalAdvice,
          ),
      );

      const finalUnified = this.ensureMandatoryFooter(
        unifiedInterpretation,
        language,
      );

      if (spreadNarrative && finalPrediction && finalAdvice) {
        return {
          spreadNarrative,
          finalPrediction,
          finalAdvice,
          unifiedInterpretation: finalUnified,
        };
      }
    } catch (error: any) {
      console.error(
        "Tarot spread synthesis error:",
        error?.response?.status,
        error?.response?.data || error?.message || error,
      );
    }

    const fallback = this.buildSpreadSynthesisFallback(
      cards,
      readings,
      spreadType,
      language,
    );

    return {
      ...fallback,
      unifiedInterpretation: this.ensureMandatoryFooter(
        fallback.unifiedInterpretation,
        language,
      ),
    };
  }

  /**
   * Generate dynamic reading based on card, user, and context
   */
  private static async generateDynamicReading(
    card: any,
    position?: string,
    language: SupportedLanguage = "English",
  ): Promise<ICardReading> {
    const personalMessage = this.adaptReadingToContext(
      card,
      position,
      "personal",
    );
    const energeticInsight = this.adaptReadingToContext(
      card,
      position,
      "insight",
    );
    const actionGuidance = this.adaptReadingToContext(card, position, "action");
    const hiddenPattern = this.adaptReadingToContext(card, position, "pattern");

    const englishReading: ICardReading = {
      cardCode: card.code,
      cardName: card.name,
      position,
      personalMessage,
      energeticInsight,
      actionGuidance,
      hiddenPattern,
      keyThemes: this.ensureKeyThemes(
        card.keyThemes || [],
        card.name,
        "English",
      ),
    };

    if (language === "English") {
      return englishReading;
    }

    return this.localizeReadingWithAI(
      englishReading,
      language,
      englishReading.keyThemes || [],
    );
  }

  private static async localizeReadingWithAI(
    reading: ICardReading,
    language: SupportedLanguage,
    keyThemes: string[],
  ): Promise<ICardReading> {
    const localizedPosition = reading.position
      ? await this.localizePositionLabel(reading.position, language)
      : undefined;

    const [
      personalMessage,
      energeticInsight,
      actionGuidance,
      hiddenPattern,
      localizedThemes,
    ] = await Promise.all([
      this.translateTextWithAI(
        reading.personalMessage,
        language,
        "tarot personal message",
      ),
      this.translateTextWithAI(
        reading.energeticInsight,
        language,
        "tarot energetic insight",
      ),
      this.translateTextWithAI(
        reading.actionGuidance,
        language,
        "tarot action guidance",
      ),
      this.translateTextWithAI(
        reading.hiddenPattern,
        language,
        "tarot hidden pattern",
      ),
      this.translateThemesWithAI(
        this.ensureKeyThemes(keyThemes, reading.cardName, "English"),
        language,
      ),
    ]);

    const ensuredThemes = this.ensureKeyThemes(
      localizedThemes,
      reading.cardName,
      language,
    );

    return {
      ...reading,
      position: localizedPosition,
      personalMessage,
      energeticInsight,
      actionGuidance,
      hiddenPattern,
      keyThemes: ensuredThemes,
    } as ICardReading;
  }

  private static async translateTextWithAI(
    text: string,
    language: SupportedLanguage,
    contextLabel: string,
  ): Promise<string> {
    if (!text || language === "English") {
      return text;
    }

    if (!GEMINI_API_KEY) {
      console.error("Tarot localization skipped: GEMINI_API_KEY is missing");
      return text;
    }

    try {
      const languageInstruction =
        language === "German"
          ? "Schreibe ausschließlich auf Deutsch in natürlicher, professioneller Sprache."
          : "Piši izključno v slovenščini v naravnem, profesionalnem in tekočem jeziku.";

      const response = await axios.post(
        `${GEMINI_API_URL}?key=${GEMINI_API_KEY}`,
        {
          contents: [
            {
              parts: [
                {
                  text: `${languageInstruction}\n\nLocalize the following ${contextLabel} for a premium tarot app.\nRequirements:\n- Preserve the exact meaning and mystical tone.\n- Rewrite naturally like a skilled native copywriter, not literal machine translation.\n- Keep grammar elegant and fluent.\n- Output one polished paragraph or sentence only.\n- No quotes, no markdown, no explanations.\n\nText:\n${text}`,
                },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.55,
            maxOutputTokens: 300,
          },
        },
        {
          headers: { "Content-Type": "application/json" },
        },
      );

      const translated =
        response.data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim?.() ||
        "";

      if (!translated) {
        return text;
      }

      return translated.replace(/^"|"$/g, "").trim();
    } catch (error: any) {
      console.error(
        "Tarot text translation error:",
        error?.response?.status,
        error?.response?.data || error?.message || error,
      );
      return text;
    }
  }

  private static async translateThemesWithAI(
    themes: string[],
    language: SupportedLanguage,
  ): Promise<string[]> {
    if (language === "English" || !themes.length) {
      return themes;
    }

    return await Promise.all(
      themes.map((theme) =>
        this.translateTextWithAI(theme, language, "tarot key theme"),
      ),
    );
  }

  private static async localizePositionLabel(
    position: string,
    language: SupportedLanguage,
  ): Promise<string> {
    if (!position || language === "English") {
      return position;
    }

    const knownPositionMap: Record<
      string,
      Record<SupportedLanguage, string>
    > = {
      "Past Influence": {
        English: "Past Influence",
        German: "Vergangener Einfluss",
        Slovenian: "Vpliv preteklosti",
      },
      "Present Situation": {
        English: "Present Situation",
        German: "Aktuelle Situation",
        Slovenian: "Trenutna situacija",
      },
      "Future Outcome": {
        English: "Future Outcome",
        German: "Zukünftiges Ergebnis",
        Slovenian: "Prihodnji izid",
      },
      "Core Issue": {
        English: "Core Issue",
        German: "Kernthema",
        Slovenian: "Osrednje vprašanje",
      },
      "Crossing Energy": {
        English: "Crossing Energy",
        German: "Kreuzende Energie",
        Slovenian: "Križajoča energija",
      },
      "Distant Past": {
        English: "Distant Past",
        German: "Ferne Vergangenheit",
        Slovenian: "Daljna preteklost",
      },
      "Recent Past": {
        English: "Recent Past",
        German: "Jüngste Vergangenheit",
        Slovenian: "Nedavna preteklost",
      },
      "Best Outcome": {
        English: "Best Outcome",
        German: "Bestmögliches Ergebnis",
        Slovenian: "Najboljši izid",
      },
      "Near Future": {
        English: "Near Future",
        German: "Nahe Zukunft",
        Slovenian: "Bližnja prihodnost",
      },
      "Your Attitude": {
        English: "Your Attitude",
        German: "Deine Haltung",
        Slovenian: "Tvoj odnos",
      },
      "External Influences": {
        English: "External Influences",
        German: "Äußere Einflüsse",
        Slovenian: "Zunanji vplivi",
      },
      "Hopes & Fears": {
        English: "Hopes & Fears",
        German: "Hoffnungen & Ängste",
        Slovenian: "Upi in strahovi",
      },
      "Final Outcome": {
        English: "Final Outcome",
        German: "Endergebnis",
        Slovenian: "Končni izid",
      },
      You: {
        English: "You",
        German: "Du",
        Slovenian: "Ti",
      },
      Partner: {
        English: "Partner",
        German: "Partner",
        Slovenian: "Partner",
      },
      "The Relationship": {
        English: "The Relationship",
        German: "Die Beziehung",
        Slovenian: "Odnos",
      },
      Challenge: {
        English: "Challenge",
        German: "Herausforderung",
        Slovenian: "Izziv",
      },
      Potential: {
        English: "Potential",
        German: "Potenzial",
        Slovenian: "Potencial",
      },
      "Current Situation": {
        English: "Current Situation",
        German: "Aktuelle Situation",
        Slovenian: "Trenutna situacija",
      },
      Opportunity: {
        English: "Opportunity",
        German: "Chance",
        Slovenian: "Priložnost",
      },
      Outcome: {
        English: "Outcome",
        German: "Ergebnis",
        Slovenian: "Izid",
      },
    };

    return (
      knownPositionMap[position]?.[language] ||
      (await this.translateTextWithAI(position, language, "tarot position"))
    );
  }

  static buildLocalizedReading(
    card: any,
    position: string | undefined,
    baseMessage: string,
    coreMeaning: string,
    keyThemes: string[],
    language: SupportedLanguage,
  ): ICardReading {
    const themeList = this.formatThemeList(keyThemes, language);
    let personalMessage = "";
    let energeticInsight = "";
    let actionGuidance = "";
    let hiddenPattern = "";

    switch (language) {
      case "German":
        personalMessage = this.pickVariant(
          position
            ? [
                `${position}: ${baseMessage} ${coreMeaning} manifestieren sich in diesem Bereich.`,
                `${position}: ${baseMessage} In diesem Bereich wirkt jetzt besonders ${coreMeaning}.`,
                `${position}: ${baseMessage} Die Energien von ${coreMeaning} entfalten sich hier deutlich.`,
              ]
            : [
                `${baseMessage} In deiner aktuellen Situation zeigt dies, dass ${coreMeaning} Gestalt annimmt.`,
                `${baseMessage} Gerade jetzt kündigt sich ${coreMeaning} in deinem Leben an.`,
                `${baseMessage} Im Moment deutet alles darauf hin, dass ${coreMeaning} an Kraft gewinnt.`,
              ],
        );
        energeticInsight = this.pickVariant([
          `Das tiefere Muster hier zeigt, dass ${coreMeaning}. Dies ist deine Einladung, diese Wahrheit jetzt zu erkennen.`,
          `Unter der Oberfläche wirkt ${coreMeaning}. Jetzt ist der Moment, dieses Muster bewusst wahrzunehmen.`,
          `Energetisch betrachtet weist alles auf ${coreMeaning} hin. Erkenne, was sich dir gerade offenbart.`,
        ]);
        actionGuidance = this.pickVariant([
          `Richte deine nächsten Schritte danach aus, dass ${baseMessage.toLowerCase()}. Diese Energie lädt dich ein, dich auf ${coreMeaning} einzulassen.`,
          `Handle so, dass ${baseMessage.toLowerCase()}. Lass dich dabei von ${coreMeaning} führen.`,
          `Für den nächsten Schritt hilft es, wenn du ${baseMessage.toLowerCase()}. Vertraue dabei auf ${coreMeaning}.`,
        ]);
        hiddenPattern = this.pickVariant([
          `Jenseits des Offensichtlichen wirkt ${coreMeaning} als unsichtbare Strömung. Dies anzuerkennen beschleunigt dein Wachstum.`,
          `Hinter den sichtbaren Ereignissen arbeitet ${coreMeaning} im Verborgenen. Wenn du das erkennst, öffnet sich Entwicklung.`,
          `Im Hintergrund webt ${coreMeaning} ein stilles Muster. Dieses Bewusstsein bringt dich schneller voran.`,
        ]);
        break;

      case "Slovenian":
        personalMessage = this.pickVariant(
          position
            ? [
                `${position}: ${baseMessage} V tej sferi se zdaj jasno odpira tema »${coreMeaning}«.`,
                `${position}: ${baseMessage} Ta položaj osvetljuje energijo »${coreMeaning}« in njen vpliv nate.`,
                `${position}: ${baseMessage} Tukaj se najmočneje pokaže sporočilo »${coreMeaning}«.`,
              ]
            : [
                `${baseMessage} V tvoji trenutni situaciji se kot osrednja nit kaže »${coreMeaning}«.`,
                `${baseMessage} Prav zdaj v tvoje življenje vstopa energija »${coreMeaning}« z večjo močjo.`,
                `${baseMessage} Ta trenutek potrjuje, da se proces »${coreMeaning}« jasno razvija.`,
              ],
        );
        energeticInsight = this.pickVariant([
          `Globlji vzorec tukaj razkriva energijo »${coreMeaning}«. To je povabilo, da prepoznaš, kaj je resnično pripravljeno na premik.`,
          `Pod površjem deluje tema »${coreMeaning}«, ki usmerja dogodke bolj, kot je videti na prvi pogled.`,
          `Energijsko ozadje kaže na »${coreMeaning}«; ko to jasno prepoznaš, dobiš več notranje jasnosti in moči.`,
        ]);
        actionGuidance = this.pickVariant([
          `Naslednji korak uskladi s sporočilom karte: ${baseMessage.toLowerCase()} Pri odločitvah se opiraj na energijo »${coreMeaning}«.`,
          `Deluj mirno in odločno: ${baseMessage.toLowerCase()} Naj te pri tem vodi tema »${coreMeaning}«.`,
          `Za najboljši napredek ostani zvest_a sporočilu »${coreMeaning}« in ga pretvori v konkreten, vsakodneven korak.`,
        ]);
        hiddenPattern = this.pickVariant([
          `Onkraj očitnega deluje neviden tok »${coreMeaning}«; ko ga ozavestiš, se odpre hitrejši napredek.`,
          `Za vidnimi dogodki se tiho plete vzorec »${coreMeaning}«, ki povezuje tvoje odločitve z dolgoročnim izidom.`,
          `V ozadju se gradi subtilna dinamika »${coreMeaning}«; zavedanje tega ti pomaga delovati bolj modro in pravočasno.`,
        ]);
        break;

      default:
        personalMessage = this.pickVariant(
          position
            ? [
                `${position}: ${baseMessage} ${coreMeaning.toLowerCase()} is manifesting in this area.`,
                `${position}: ${baseMessage} This area is currently shaped by ${coreMeaning.toLowerCase()}.`,
                `${position}: ${baseMessage} The energy of ${coreMeaning.toLowerCase()} is unfolding here now.`,
              ]
            : [
                `${baseMessage} In your current situation, this suggests ${coreMeaning.toLowerCase()} is taking form.`,
                `${baseMessage} Right now, ${coreMeaning.toLowerCase()} is beginning to take shape in your life.`,
                `${baseMessage} This moment points toward ${coreMeaning.toLowerCase()} gaining momentum.`,
              ],
        );
        energeticInsight = this.pickVariant([
          `The deeper pattern here shows that ${coreMeaning.toLowerCase()}. This is your invitation to recognize this truth now.`,
          `Beneath the surface, the real movement is ${coreMeaning.toLowerCase()}. Let yourself notice what is being revealed.`,
          `At an energetic level, this points to ${coreMeaning.toLowerCase()}. Recognizing it now changes how you move forward.`,
        ]);
        actionGuidance = this.pickVariant([
          `Align your next steps with ${baseMessage.toLowerCase()}. This energy invites you to lean into ${coreMeaning.toLowerCase()}.`,
          `Let your next move reflect this truth: ${baseMessage.toLowerCase()}. Trust the momentum of ${coreMeaning.toLowerCase()}.`,
          `Move in a way that honors the message to ${baseMessage.toLowerCase()}. This supports ${coreMeaning.toLowerCase()} unfolding naturally.`,
        ]);
        hiddenPattern = this.pickVariant([
          `Beyond what meets the eye: ${coreMeaning.toLowerCase()} operates as an invisible current. Acknowledging this accelerates your growth.`,
          `Behind visible events, ${coreMeaning.toLowerCase()} is quietly steering the process. Seeing this clearly helps you evolve faster.`,
          `There is an unseen pattern of ${coreMeaning.toLowerCase()} moving underneath everything. Naming it gives you deeper power.`,
        ]);
    }

    if (themeList) {
      energeticInsight = this.maybeAddThemeTail(
        energeticInsight,
        themeList,
        language,
      );
      actionGuidance = this.maybeAddThemeTail(
        actionGuidance,
        themeList,
        language,
      );
    }

    return {
      cardCode: card.code,
      cardName: card.name,
      position,
      personalMessage,
      energeticInsight,
      actionGuidance,
      hiddenPattern,
      keyThemes,
    } as ICardReading;
  }

  private static pickVariant(variants: string[]): string {
    return (
      variants[Math.floor(Math.random() * variants.length)] || variants[0] || ""
    );
  }

  private static formatThemeList(
    keyThemes: string[],
    language: SupportedLanguage,
  ): string {
    const themes = keyThemes.filter(Boolean).slice(0, 3);
    if (!themes.length) {
      return "";
    }

    if (themes.length === 1) {
      return themes[0];
    }

    const conjunction =
      language === "German"
        ? " und "
        : language === "Slovenian"
          ? " in "
          : " and ";

    return `${themes.slice(0, -1).join(", ")}${conjunction}${themes[themes.length - 1]}`;
  }

  private static maybeAddThemeTail(
    text: string,
    themeList: string,
    language: SupportedLanguage,
  ): string {
    const tails = {
      English: [
        ` Key themes: ${themeList}.`,
        ` The strongest threads here are ${themeList}.`,
      ],
      German: [
        ` Zentrale Themen dabei sind ${themeList}.`,
        ` Die stärksten Motive hier sind ${themeList}.`,
      ],
      Slovenian: [
        ` Ključne teme tukaj so ${themeList}.`,
        ` Najmočnejše niti tukaj so ${themeList}.`,
      ],
    } as const;

    if (Math.random() < 0.5) {
      return text;
    }

    return `${text}${this.pickVariant([...tails[language]])}`;
  }

  /**
   * Adapt reading based on card meaning, user context, and reading type
   */
  private static adaptReadingToContext(
    card: any,
    position?: string,
    readingType: string = "personal",
  ): string {
    const cardName = card?.name || "this card";
    const energy = `the archetypal energy of ${cardName}`;

    // Multiple variations for each reading type to prevent templates
    const variations: Record<string, string[]> = {
      personal: [
        `In your current situation, ${energy} is becoming active and shaping the emotional tone of this phase.`,
        `You are being called to meet ${energy} as it awakens within your inner landscape.`,
        `The presence of ${energy} is now undeniable in how your life is unfolding.`,
        `What you are experiencing reflects ${energy} working through your consciousness.`,
        `${energy} is the invisible conductor of your current circumstances.`,
      ],
      insight: [
        `At a deeper level, ${energy} reveals what is driving events beneath the surface and invites conscious awareness.`,
        `The profound truth whispered by ${energy} is that transformation happens through surrender to necessity.`,
        `Beyond the obvious, ${energy} speaks of forces gathering in the unseen realms.`,
        `The secret layer of meaning holds that ${energy} is preparing you for something imminent.`,
        `Intuitively, ${energy} communicates that you possess more power than you realize.`,
      ],
      action: [
        `Align your next steps with ${energy}, choosing clear and grounded action over impulsive reactions.`,
        `The guidance is to embody ${energy} through deliberate, conscious choices moving forward.`,
        `Let ${energy} inform your decisions: move with intention, not habit or fear.`,
        `Your path forward requires honoring ${energy} by acting from your deepest truth.`,
        `Channel ${energy} into concrete steps that reflect who you are becoming.`,
      ],
      pattern: [
        `Beyond what meets the eye, ${energy} operates as an invisible current; naming it clearly accelerates your growth.`,
        `The recurring cycle at work here is ${energy} teaching you about yourself through repetition.`,
        `There exists a pattern—${energy}—that has shaped your choices more than you know.`,
        `The underlying architecture of your situation is woven from ${energy}.`,
        `Notice how ${energy} keeps circling back; this is your soul's curriculum.`,
      ],
    };

    const typeVariations = variations[readingType] || [
      `The message of ${cardName} is active in your current cycle.`,
    ];

    let adapted =
      typeVariations[Math.floor(Math.random() * typeVariations.length)];

    if (position && readingType === "personal") {
      const positionVariations = [
        `${position}: ${energy} is manifesting clearly in this area of your life.`,
        `In the context of ${position}, ${energy} shapes your experience directly.`,
        `${position} reveals itself through ${energy}, which is now active here.`,
      ];
      adapted =
        positionVariations[
          Math.floor(Math.random() * positionVariations.length)
        ];
    }

    return adapted;
  }

  /**
   * Get card by code
   */
  static async getCardByCode(code: string) {
    try {
      const card = await TarotCard.findOne({ code });
      if (!card) {
        throw new ApiError(404, "Card not found");
      }
      return card;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get all cards
   */
  static async getAllCards() {
    try {
      return await TarotCard.find({}).sort({ code: 1 });
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get user's reading history
   */
  static async getUserReadings(userId: string, limit: number = 10) {
    try {
      const user = await User.findById(userId).select("language").lean();
      const userLanguage = this.normalizeLanguage(user?.language);

      const readings = await TarotReading.find({ userId })
        .sort({ createdAt: -1 })
        .limit(limit)
        .lean();

      if (userLanguage === "English") {
        return (readings || []).map((reading: any) => {
          const unifiedInterpretation = this.normalizeUnifiedNarrative(
            reading.unifiedInterpretation ||
              this.composeUnifiedInterpretation(
                reading.spreadNarrative || "",
                reading.finalPrediction || "",
                reading.finalAdvice || "",
              ),
          );

          return {
            ...reading,
            unifiedInterpretation: this.ensureMandatoryFooter(
              unifiedInterpretation,
              userLanguage,
            ),
          };
        });
      }

      return await Promise.all(
        readings.map(async (reading: any) => {
          const cardDocs = await TarotCard.find({
            code: { $in: reading.cards },
          })
            .select("code keyThemes")
            .lean();
          const cardThemeMap = new Map(
            cardDocs.map((card: any) => [card.code, card.keyThemes || []]),
          );

          const localizedReadings = await Promise.all(
            (reading.readings || []).map((entry: any) =>
              this.localizeReadingWithAI(
                entry,
                userLanguage,
                cardThemeMap.get(entry.cardCode) || [],
              ),
            ),
          );

          const [spreadNarrative, finalPrediction, finalAdvice, unifiedRaw] =
            await Promise.all([
              reading.spreadNarrative
                ? this.translateTextWithAI(
                    reading.spreadNarrative,
                    userLanguage,
                    "tarot spread narrative",
                  )
                : reading.spreadNarrative,
              reading.finalPrediction
                ? this.translateTextWithAI(
                    reading.finalPrediction,
                    userLanguage,
                    "tarot final prediction",
                  )
                : reading.finalPrediction,
              reading.finalAdvice
                ? this.translateTextWithAI(
                    reading.finalAdvice,
                    userLanguage,
                    "tarot final advice",
                  )
                : reading.finalAdvice,
              reading.unifiedInterpretation
                ? this.translateTextWithAI(
                    reading.unifiedInterpretation,
                    userLanguage,
                    "tarot unified interpretation",
                  )
                : reading.unifiedInterpretation,
            ]);

          const unifiedInterpretation = this.normalizeUnifiedNarrative(
            unifiedRaw ||
              this.composeUnifiedInterpretation(
                spreadNarrative || "",
                finalPrediction || "",
                finalAdvice || "",
              ),
          );

          return {
            ...reading,
            readings: localizedReadings,
            spreadNarrative,
            finalPrediction,
            finalAdvice,
            unifiedInterpretation: this.ensureMandatoryFooter(
              unifiedInterpretation,
              userLanguage,
            ),
          };
        }),
      );
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get specific reading by ID
   */
  static async getReadingById(readingId: string, userId: string) {
    try {
      const user = await User.findById(userId).select("language").lean();
      const userLanguage = this.normalizeLanguage(user?.language);

      const reading = await TarotReading.findOne({
        _id: readingId,
        userId,
      }).lean();

      if (!reading) {
        throw new ApiError(404, "Reading not found");
      }

      if (userLanguage === "English") {
        const unifiedInterpretation = this.normalizeUnifiedNarrative(
          (reading as any).unifiedInterpretation ||
            this.composeUnifiedInterpretation(
              (reading as any).spreadNarrative || "",
              (reading as any).finalPrediction || "",
              (reading as any).finalAdvice || "",
            ),
        );

        return {
          ...reading,
          unifiedInterpretation: this.ensureMandatoryFooter(
            unifiedInterpretation,
            userLanguage,
          ),
        };
      }

      const cardDocs = await TarotCard.find({ code: { $in: reading.cards } })
        .select("code keyThemes")
        .lean();
      const cardThemeMap = new Map(
        cardDocs.map((card: any) => [card.code, card.keyThemes || []]),
      );

      const localizedReadings = await Promise.all(
        (reading.readings || []).map((entry: any) =>
          this.localizeReadingWithAI(
            entry,
            userLanguage,
            cardThemeMap.get(entry.cardCode) || [],
          ),
        ),
      );

      const [spreadNarrative, finalPrediction, finalAdvice, unifiedRaw] =
        await Promise.all([
          reading.spreadNarrative
            ? this.translateTextWithAI(
                reading.spreadNarrative,
                userLanguage,
                "tarot spread narrative",
              )
            : reading.spreadNarrative,
          reading.finalPrediction
            ? this.translateTextWithAI(
                reading.finalPrediction,
                userLanguage,
                "tarot final prediction",
              )
            : reading.finalPrediction,
          reading.finalAdvice
            ? this.translateTextWithAI(
                reading.finalAdvice,
                userLanguage,
                "tarot final advice",
              )
            : reading.finalAdvice,
          reading.unifiedInterpretation
            ? this.translateTextWithAI(
                reading.unifiedInterpretation,
                userLanguage,
                "tarot unified interpretation",
              )
            : reading.unifiedInterpretation,
        ]);

      const unifiedInterpretation = this.normalizeUnifiedNarrative(
        unifiedRaw ||
          this.composeUnifiedInterpretation(
            spreadNarrative || "",
            finalPrediction || "",
            finalAdvice || "",
          ),
      );

      return {
        ...reading,
        readings: localizedReadings,
        spreadNarrative,
        finalPrediction,
        finalAdvice,
        unifiedInterpretation: this.ensureMandatoryFooter(
          unifiedInterpretation,
          userLanguage,
        ),
      };
    } catch (error) {
      throw error;
    }
  }
}
