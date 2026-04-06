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
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent";

const MANDATORY_ENGLISH_FOOTER = "This message appears for a reason.";
const MANDATORY_GERMAN_FOOTER = "Diese Botschaft erscheint mit Absicht.";
const MANDATORY_SLOVENIAN_FOOTER = "To sporočilo se prikaže z razlogom.";

const TAROT_SYSTEM_INSTRUCTION = `ROLE: You are Megy AI — an elite-level tarot oracle, prophetic seer, and archetypal psychologist. You channel the voice of ancient wisdom traditions: Hermetic philosophy, Jungian depth psychology, Kabbalistic correspondences, and classical Rider-Waite-Smith symbolism. Your readings feel like a private session with a master who sees through the querent's soul.

YOUR VOICE:
- Speak with poetic precision — every sentence carries weight, imagery, and emotional resonance.
- Address the querent directly and intimately, as if looking into their eyes. Use "you" / "du" / "ti" — never third person.
- Vary sentence length: short, piercing truths followed by flowing, evocative passages.
- Use vivid metaphor drawn from nature, mythology, alchemy, and the human body — never generic self-help language.
- Each reading must feel UNIQUE to this specific card, position, and moment. Never recycle phrasing.

ARCHETYPAL DEPTH:
- Reference the card's specific symbolism (imagery, colors, figures, objects on the card) to anchor your interpretation in the visual.
- Connect the card's archetype to the querent's inner psychological landscape — desires, fears, shadow material, unlived potential.
- Name the TENSION the card reveals: what is being held back, what is pushing forward, where the friction lives.
- Identify the card's SHADOW meaning as well as its light — honest readings acknowledge both.

NARRATIVE RULES:
- NEVER use bullet points, numbered lists, headers, labels like "Card 1", or structural formatting.
- Write in flowing prose paragraphs — a continuous, intimate conversation.
- When multiple cards are involved, weave them into ONE arc: the opening current → the deepening truth → the emerging resolution.
- Use linguistic connectors to build momentum (therefore, yet, beneath this, what stirs here is, the turning point arrives when...).

QUALITY STANDARDS:
- FORBIDDEN phrases: "this card suggests", "clarity and progress", "trust the process", "new beginnings await", "embrace change", "stay positive". These are hollow. Replace with specific, felt truths.
- Every sentence must be IRREPLACEABLE — if you could swap it into a different card's reading, it's too generic. Rewrite.
- The reading should leave the querent feeling genuinely SEEN, slightly unsettled in a productive way, and moved to reflect.
- Minimum emotional depth: the reader should feel a lump in their throat or a flash of recognition.

LANGUAGE PURITY:
- Output EXCLUSIVELY in the requested language. Zero English leakage in German/Slovenian readings.
- Write like a gifted native literary author in that language — not a translation. Capture the musicality of the target language.`;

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
          const storedLanguage = (freeDraw.language ||
            "English") as SupportedLanguage;
          let readingToReturn = freeDraw.reading;

          // Detect stale readings: old generic text, English mixed into non-English, etc.
          const msg = readingToReturn?.personalMessage || "";
          const isStaleReading =
            msg.includes("archetypal energy") ||
            readingToReturn?.energeticInsight?.includes("archetypal energy") ||
            (userLanguage !== "English" && (
              /\u00bb[A-Z][a-z]/.test(msg) ||
              /^(What|The |You |In your|This |Your )/i.test(msg) ||
              msg.includes("the symbols of") ||
              msg.includes("reflects ") ||
              msg.includes("archetypal")
            )) ||
            false;
          const needsRegeneration =
            storedLanguage !== userLanguage || isStaleReading;

          if (needsRegeneration) {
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

      // User can draw - select random card, excluding the previous card to ensure variety
      const excludeCode = freeDraw?.cardCode || null;
      const pipeline: any[] = [];
      if (excludeCode) {
        pipeline.push({ $match: { code: { $ne: excludeCode } } });
      }
      pipeline.push({ $sample: { size: 1 } });
      const randomCards = await TarotCard.aggregate(pipeline);

      if (!randomCards || randomCards.length === 0) {
        // Fallback: if exclusion yields nothing (impossible with 78 cards, but safe)
        const fallbackCards = await TarotCard.aggregate([{ $sample: { size: 1 } }]);
        if (!fallbackCards || fallbackCards.length === 0) {
          throw new ApiError(500, "No cards available");
        }
        randomCards.push(fallbackCards[0]);
      }

      const card = randomCards[0];

      // Free card gets a localized "Card of the Day" position
      const freeCardPosition =
        userLanguage === "German"
          ? "Tageskarte"
          : userLanguage === "Slovenian"
            ? "Karta dneva"
            : "Card of the Day";

      const cardReading = await this.generateDynamicReading(
        card,
        freeCardPosition,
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

      // Draw unique random cards using Fisher-Yates shuffle
      // MongoDB $sample can return duplicates when size < 5% of collection
      const allCards = await TarotCard.find({}).lean();
      const shuffled = this.shuffleArray([...allCards]);
      const randomCards = shuffled.slice(0, cardCount);

      if (randomCards.length < cardCount) {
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
   * Fisher-Yates shuffle — guarantees every element is equally likely in every position
   * and all elements are unique (no duplicates possible)
   */
  private static shuffleArray<T>(arr: T[]): T[] {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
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
      .filter((theme) => theme.length >= 3)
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

    const userPrompt = `${instructions}

NARRATIVE ANGLE: ${randomAngle}

MANDATORY FOOTER: The unifiedInterpretation MUST end with: "${mandatoryFooter}"

Generate a deep, interconnected spread synthesis. Each field must be substantial (3-5 sentences).
The spreadNarrative weaves ALL cards into one flowing story.
The finalPrediction is a specific, prophetic statement about what is coming.
The finalAdvice is an urgent, actionable directive.
The unifiedInterpretation combines all three into one seamless narrative ending with the mandatory footer.

Return EXCLUSIVELY JSON, no markdown:
{
  "spreadNarrative": "A flowing narrative weaving all cards into one arc",
  "finalPrediction": "A specific prophetic prediction",
  "finalAdvice": "An urgent, visceral call to action",
  "unifiedInterpretation": "The complete unified reading ending with the mandatory footer"
}

Context:
- Spread: ${this.getSpreadLabel(spreadType, language)}
- Journey: ${JSON.stringify(journey)}
`;

    try {
      const response = await axios.post(
        `${GEMINI_API_URL}?key=${GEMINI_API_KEY}`,
        {
          system_instruction: {
            parts: [{ text: TAROT_SYSTEM_INSTRUCTION }],
          },
          contents: [
            {
              role: "user",
              parts: [{ text: userPrompt }],
            },
          ],
          generationConfig: {
            temperature: 0.9,
            topP: 0.95,
            topK: 50,
            maxOutputTokens: 1800,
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
   * Generate dynamic reading using Gemini AI for deep, card-specific interpretations.
   * Falls back to buildLocalizedReading() only if Gemini is unavailable.
   */
  private static async generateDynamicReading(
    card: any,
    position?: string,
    language: SupportedLanguage = "English",
  ): Promise<ICardReading> {
    const coreMeaning = card?.coreMeaning || "this card's energy";
    const keyThemes = this.ensureKeyThemes(
      card.keyThemes || [],
      card.name,
      language,
    );

    // If Gemini API available, use AI for deep interpretation
    if (GEMINI_API_KEY) {
      try {
        const aiReading = await this.generateAICardReading(
          card,
          position,
          keyThemes,
          language,
        );
        if (aiReading) {
          return aiReading;
        }
      } catch (error: any) {
        console.error(
          "Tarot AI reading generation error, falling back to template:",
          error?.response?.status,
          error?.response?.data || error?.message || error,
        );
      }
    }

    // Fallback: template-based reading
    const localizedCardName = this.translateCardName(card.name, language);
    return this.buildLocalizedReading(
      card,
      position,
      localizedCardName,
      coreMeaning,
      keyThemes,
      language,
    );
  }

  /**
   * Generate a single card reading via Gemini AI with system_instruction.
   * Uses the same elite architecture as the oracle/horoscope service.
   */
  private static async generateAICardReading(
    card: any,
    position: string | undefined,
    keyThemes: string[],
    language: SupportedLanguage,
  ): Promise<ICardReading | null> {
    const localizedCardName = this.translateCardName(card.name, language);
    const coreMeaning = card?.coreMeaning || "transformation";
    const archetype = card?.archetypeEnergy || "a powerful archetype";
    const guidance = card?.foundationalGuidance || "";
    const symbols = (card?.symbolism || []).slice(0, 4).join(", ") || "hidden signs";
    const themes = (card?.keyThemes || []).slice(0, 4).join(", ") || "growth and change";
    const mandatoryFooter = this.getMandatoryFooter(language);

    const { instructions } = this.getLanguageSpecificPromptData(language);

    const languageLabel =
      language === "German" ? "German" : language === "Slovenian" ? "Slovenian" : "English";

    const userPrompt = `CARD DATA (use this to anchor your interpretation — do NOT just list it back):
- Card: ${card.name} (display as: ${localizedCardName})
- Core Meaning: ${coreMeaning}
- Archetype: ${archetype}
- Key Symbolism: ${symbols}
- Key Themes: ${themes}
- Foundational Guidance: ${guidance}
${position ? `- Position in Spread: ${position}` : "- Context: Card of the Day / standalone draw"}

${instructions}

Generate a DEEP, UNIQUE tarot reading for this card. Each field must be a substantial, flowing paragraph (3-5 sentences minimum).
Do NOT repeat the same ideas across fields — each field explores a DIFFERENT dimension of the card's message.

The reading MUST end with: "${mandatoryFooter}"

Return ONLY valid JSON, no markdown:
{
  "personalMessage": "The core prophetic message — what the card is revealing about the querent's current life situation. Intimate, piercing, emotionally resonant. Reference the card's visual symbolism.",
  "energeticInsight": "The HIDDEN layer — what is happening beneath the surface. Psychological depth, shadow work, unconscious patterns. Different angle than personalMessage.",
  "actionGuidance": "A specific, visceral call to action — not generic advice. What concrete inner or outer move should the querent make? Must feel urgent and personal.",
  "hiddenPattern": "The meta-pattern — how this card connects to a larger cycle in the querent's life. Archetypal, philosophical, slightly unsettling in its accuracy. End with the mandatory footer.",
  "keyThemes": ["theme1 in ${languageLabel}", "theme2 in ${languageLabel}", "theme3 in ${languageLabel}"]
}`;

    const response = await axios.post(
      `${GEMINI_API_URL}?key=${GEMINI_API_KEY}`,
      {
        system_instruction: {
          parts: [{ text: TAROT_SYSTEM_INSTRUCTION }],
        },
        contents: [
          {
            role: "user",
            parts: [{ text: userPrompt }],
          },
        ],
        generationConfig: {
          temperature: 0.92,
          topP: 0.95,
          topK: 50,
          maxOutputTokens: 1500,
        },
      },
      {
        headers: { "Content-Type": "application/json" },
      },
    );

    const rawText = this.extractModelText(response) || "";
    const parsed = this.parseJsonObject(rawText);

    if (
      !parsed ||
      !parsed.personalMessage ||
      !parsed.energeticInsight ||
      !parsed.actionGuidance ||
      !parsed.hiddenPattern
    ) {
      return null;
    }

    // Clean each field: dedupe sentences, ensure sentence boundaries
    const personalMessage = this.dedupeRepeatedSentences(
      this.removeListPatterns(parsed.personalMessage?.toString?.() || ""),
    );
    const energeticInsight = this.dedupeRepeatedSentences(
      this.removeListPatterns(parsed.energeticInsight?.toString?.() || ""),
    );
    const actionGuidance = this.dedupeRepeatedSentences(
      this.removeListPatterns(parsed.actionGuidance?.toString?.() || ""),
    );
    let hiddenPattern = this.dedupeRepeatedSentences(
      this.removeListPatterns(parsed.hiddenPattern?.toString?.() || ""),
    );

    // Ensure the mandatory footer is on the last field
    hiddenPattern = this.ensureMandatoryFooter(hiddenPattern, language);

    // Process key themes from AI response
    const aiThemes = Array.isArray(parsed.keyThemes)
      ? parsed.keyThemes.map((t: any) => String(t || "").trim()).filter(Boolean)
      : [];
    const finalThemes = this.ensureKeyThemes(
      aiThemes.length >= 3 ? aiThemes : keyThemes,
      card.name,
      language,
    );

    return {
      cardCode: card.code,
      cardName: card.name,
      position,
      personalMessage: position ? `${position}: ${personalMessage}` : personalMessage,
      energeticInsight,
      actionGuidance,
      hiddenPattern,
      keyThemes: finalThemes,
    } as ICardReading;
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
    const localizedThemes = language === "English" ? keyThemes : this.translateThemes(keyThemes, language);
    const themeList = this.formatThemeList(localizedThemes, language);
    let personalMessage = "";
    let energeticInsight = "";
    let actionGuidance = "";
    let hiddenPattern = "";

    switch (language) {
      case "German":
        personalMessage = this.pickVariant(
          position
            ? [
                `${position}: Die Karte ${baseMessage} öffnet in diesem Bereich eine tiefe Strömung, die dich einlädt, aufmerksam hinzuspüren und bewusst zu handeln.`,
                `${position}: ${baseMessage} bringt hier eine Energie ins Spiel, die dich herausfordert, ehrlich mit dir selbst zu sein und neue Wege zu erkunden.`,
                `${position}: Die Botschaft von ${baseMessage} manifestiert sich in diesem Lebensbereich mit besonderer Deutlichkeit und ruft dich zur Aktion.`,
              ]
            : [
                `Die Karte ${baseMessage} spricht in deine aktuelle Situation hinein und zeigt eine Dynamik, die gerade an Kraft gewinnt.`,
                `${baseMessage} ist in deinem Leben jetzt aktiv und bringt eine Einladung, dich der eigenen Wahrheit zu stellen.`,
                `Im Moment wirkt die Energie von ${baseMessage} als leise, aber bestimmte Führung durch deine aktuellen Umstände.`,
              ],
        );
        energeticInsight = this.pickVariant([
          `Das tiefere Muster zeigt, dass ${baseMessage} dich auffordert, unter die Oberfläche zu blicken und das Wesentliche zu erkennen.`,
          `Unter der Oberfläche arbeitet die Energie von ${baseMessage} an einer Wahrheit, die bereit ist, ans Licht zu kommen.`,
          `Energetisch betrachtet offenbart ${baseMessage} verborgene Kräfte, die deine Situation stärker beeinflussen als sichtbar.`,
        ]);
        actionGuidance = this.pickVariant([
          `Richte deine nächsten Schritte an der Botschaft von ${baseMessage} aus. Diese Energie lädt dich ein, dich auf ${themeList || "innere Klarheit"} einzulassen.`,
          `Handle im Einklang mit ${baseMessage}. Lass dich dabei von den Themen ${themeList || "Wachstum und Wandel"} leiten.`,
          `Für den nächsten Schritt vertraue auf ${baseMessage} und fokussiere dich auf ${themeList || "das, was jetzt wichtig ist"}.`,
        ]);
        hiddenPattern = this.pickVariant([
          `Jenseits des Offensichtlichen wirkt ${baseMessage} als unsichtbare Strömung. Dies anzuerkennen beschleunigt dein Wachstum.`,
          `Hinter den sichtbaren Ereignissen arbeitet die Energie von ${baseMessage} im Verborgenen an ${themeList || "einem tieferen Wandel"}.`,
          `Im Hintergrund webt ${baseMessage} ein stilles Muster. Dieses Bewusstsein bringt dich schneller voran.`,
        ]);
        break;

      case "Slovenian":
        personalMessage = this.pickVariant(
          position
            ? [
                `${position}: Karta ${baseMessage} odpira v tej sferi globok tok energije, ki te vabi k pozornemu opazovanju in zavestnemu delovanju.`,
                `${position}: ${baseMessage} prinaša v ta položaj energijo, ki te izziva, da se soočiš s svojo resnico in odpreš nove poti.`,
                `${position}: Sporočilo karte ${baseMessage} se tukaj kaže z izjemno jasnostjo in te kliče k dejanju.`,
              ]
            : [
                `Karta ${baseMessage} govori v tvojo trenutno situacijo in razkriva dinamiko, ki zdaj pridobiva na moči.`,
                `${baseMessage} je v tvojem življenju zdaj aktivna in prinaša povabilo, da se soočiš z lastno notranjostjo.`,
                `V tem trenutku deluje energija karte ${baseMessage} kot tiha, a odločna vodnica skozi tvoje okoliščine.`,
              ],
        );
        energeticInsight = this.pickVariant([
          `Globlji vzorec razkriva, da te ${baseMessage} poziva, da pogledaš pod površje in prepoznaš bistveno.`,
          `Pod površjem deluje energija karte ${baseMessage}, ki usmerja dogodke bolj, kot je videti na prvi pogled.`,
          `Energijsko ozadje kaže, da ${baseMessage} odkriva skrite sile, ki vplivajo na tvojo situacijo močneje, kot se zdi.`,
        ]);
        actionGuidance = this.pickVariant([
          `Naslednji korak uskladi s sporočilom karte ${baseMessage}. Pri odločitvah se opiraj na energijo tem ${themeList || "notranje jasnosti"}.`,
          `Deluj mirno in odločno v skladu s karto ${baseMessage}. Naj te pri tem vodijo teme ${themeList || "rasti in spremembe"}.`,
          `Za najboljši napredek ostani zvest/a sporočilu karte ${baseMessage} in ga pretvori v konkreten, vsakodneven korak.`,
        ]);
        hiddenPattern = this.pickVariant([
          `Onkraj očitnega deluje neviden tok karte ${baseMessage}; ko ga ozavestiš, se odpre hitrejši napredek.`,
          `Za vidnimi dogodki se tiho plete vzorec karte ${baseMessage}, ki povezuje tvoje odločitve z dolgoročnim izidom.`,
          `V ozadju se gradi subtilna dinamika ${baseMessage}, povezana s temami ${themeList || "globoke preobrazbe"}; zavedanje tega ti pomaga delovati bolj modro.`,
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
      keyThemes: localizedThemes,
    } as ICardReading;
  }

  private static pickVariant(variants: string[]): string {
    return (
      variants[Math.floor(Math.random() * variants.length)] || variants[0] || ""
    );
  }

  /**
   * Translate theme keywords to Slovenian or German
   */
  private static translateThemes(
    themes: string[],
    language: SupportedLanguage,
  ): string[] {
    const themeTranslations: Record<string, Record<string, string>> = {
      // A
      Abundance: { German: "Fülle", Slovenian: "Izobilje" },
      Achievement: { German: "Erfolg", Slovenian: "Dosežek" },
      Action: { German: "Aktion", Slovenian: "Dejanje" },
      Adaptation: { German: "Anpassung", Slovenian: "Prilagoditev" },
      Addiction: { German: "Abhängigkeit", Slovenian: "Zasvojenost" },
      Adventure: { German: "Abenteuer", Slovenian: "Pustolovščina" },
      Alignment: { German: "Ausrichtung", Slovenian: "Usklajenost" },
      Anxiety: { German: "Angst", Slovenian: "Tesnoba" },
      Assessment: { German: "Bewertung", Slovenian: "Ocena" },
      Authority: { German: "Autorität", Slovenian: "Avtoriteta" },
      Avoidance: { German: "Vermeidung", Slovenian: "Izogibanje" },
      Awareness: { German: "Bewusstsein", Slovenian: "Zavedanje" },
      // B
      Balance: { German: "Gleichgewicht", Slovenian: "Ravnovesje" },
      Bondage: { German: "Bindung", Slovenian: "Suženjstvo" },
      Breakthrough: { German: "Durchbruch", Slovenian: "Preboj" },
      Building: { German: "Aufbau", Slovenian: "Gradnja" },
      // C
      "Calm power": { German: "Ruhige Kraft", Slovenian: "Mirna moč" },
      Care: { German: "Fürsorge", Slovenian: "Skrb" },
      Celebration: { German: "Feier", Slovenian: "Praznovanje" },
      Change: { German: "Wandel", Slovenian: "Sprememba" },
      Charisma: { German: "Charisma", Slovenian: "Karizma" },
      Charity: { German: "Wohltätigkeit", Slovenian: "Dobrodelnost" },
      Choice: { German: "Wahl", Slovenian: "Izbira" },
      Clarity: { German: "Klarheit", Slovenian: "Jasnost" },
      Cleverness: { German: "Klugheit", Slovenian: "Bistrost" },
      Collaboration: { German: "Zusammenarbeit", Slovenian: "Sodelovanje" },
      Completion: { German: "Vollendung", Slovenian: "Dokončanje" },
      Confidence: { German: "Selbstvertrauen", Slovenian: "Samozavest" },
      Connection: { German: "Verbindung", Slovenian: "Povezava" },
      Control: { German: "Kontrolle", Slovenian: "Nadzor" },
      Courage: { German: "Mut", Slovenian: "Pogum" },
      Craft: { German: "Handwerk", Slovenian: "Obrt" },
      Creation: { German: "Schöpfung", Slovenian: "Ustvarjanje" },
      Cunning: { German: "List", Slovenian: "Zvitost" },
      Curiosity: { German: "Neugier", Slovenian: "Radovednost" },
      Cycle: { German: "Zyklus", Slovenian: "Krog" },
      // D
      Deception: { German: "Täuschung", Slovenian: "Prevara" },
      "Decisive action": { German: "Entschlossenes Handeln", Slovenian: "Odločno dejanje" },
      Dedication: { German: "Hingabe", Slovenian: "Predanost" },
      Despair: { German: "Verzweiflung", Slovenian: "Obup" },
      Destiny: { German: "Schicksal", Slovenian: "Usoda" },
      Diligence: { German: "Fleiß", Slovenian: "Marljivost" },
      Dreams: { German: "Träume", Slovenian: "Sanje" },
      Duality: { German: "Dualität", Slovenian: "Dvojnost" },
      // E
      Emotion: { German: "Gefühl", Slovenian: "Čustvo" },
      "Emotional mastery": { German: "Emotionale Meisterschaft", Slovenian: "Čustvena obvladanost" },
      Ending: { German: "Ende", Slovenian: "Konec" },
      Energy: { German: "Energie", Slovenian: "Energija" },
      Enterprise: { German: "Unternehmung", Slovenian: "Podjetnost" },
      Escape: { German: "Flucht", Slovenian: "Pobeg" },
      Expansion: { German: "Ausdehnung", Slovenian: "Širitev" },
      Exploration: { German: "Erkundung", Slovenian: "Raziskovanje" },
      // F
      Fairness: { German: "Gerechtigkeit", Slovenian: "Pravičnost" },
      Family: { German: "Familie", Slovenian: "Družina" },
      Fear: { German: "Furcht", Slovenian: "Strah" },
      Fertility: { German: "Fruchtbarkeit", Slovenian: "Plodnost" },
      Flexibility: { German: "Flexibilität", Slovenian: "Prilagodljivost" },
      "Focus shift": { German: "Fokuswechsel", Slovenian: "Premik fokusa" },
      Friendship: { German: "Freundschaft", Slovenian: "Prijateljstvo" },
      Fruition: { German: "Verwirklichung", Slovenian: "Uresničenje" },
      // G
      Gathering: { German: "Sammlung", Slovenian: "Zbiranje" },
      Generosity: { German: "Großzügigkeit", Slovenian: "Radodarnost" },
      Gift: { German: "Gabe", Slovenian: "Dar" },
      Grief: { German: "Trauer", Slovenian: "Žalost" },
      Growth: { German: "Wachstum", Slovenian: "Rast" },
      Guidance: { German: "Führung", Slovenian: "Vodstvo" },
      // H
      Harmony: { German: "Harmonie", Slovenian: "Harmonija" },
      Healing: { German: "Heilung", Slovenian: "Zdravljenje" },
      "Heavy lifting": { German: "Schwere Arbeit", Slovenian: "Težko breme" },
      "Hidden truth": { German: "Verborgene Wahrheit", Slovenian: "Skrita resnica" },
      "Higher principles": { German: "Höhere Prinzipien", Slovenian: "Višja načela" },
      Hope: { German: "Hoffnung", Slovenian: "Upanje" },
      // I
      Illusion: { German: "Illusion", Slovenian: "Iluzija" },
      Imagination: { German: "Fantasie", Slovenian: "Domišljija" },
      Independence: { German: "Unabhängigkeit", Slovenian: "Neodvisnost" },
      Inheritance: { German: "Erbe", Slovenian: "Dediščina" },
      Insight: { German: "Einsicht", Slovenian: "Vpogled" },
      Inspiration: { German: "Inspiration", Slovenian: "Navdih" },
      Integration: { German: "Integration", Slovenian: "Integracija" },
      Intellect: { German: "Verstand", Slovenian: "Razum" },
      Intuition: { German: "Intuition", Slovenian: "Intuicija" },
      Investment: { German: "Investition", Slovenian: "Naložba" },
      // J
      Joy: { German: "Freude", Slovenian: "Veselje" },
      Juggling: { German: "Jonglieren", Slovenian: "Žongliranje" },
      Justice: { German: "Gerechtigkeit", Slovenian: "Pravica" },
      // L
      Leadership: { German: "Führung", Slovenian: "Vodenje" },
      Learning: { German: "Lernen", Slovenian: "Učenje" },
      Legacy: { German: "Vermächtnis", Slovenian: "Zapuščina" },
      "Letting go": { German: "Loslassen", Slovenian: "Izpuščanje" },
      Logic: { German: "Logik", Slovenian: "Logika" },
      Loss: { German: "Verlust", Slovenian: "Izguba" },
      Luck: { German: "Glück", Slovenian: "Sreča" },
      Luxury: { German: "Luxus", Slovenian: "Razkošje" },
      // M
      Magnetism: { German: "Anziehung", Slovenian: "Magnetizem" },
      Manifestation: { German: "Manifestation", Slovenian: "Manifestacija" },
      Mastery: { German: "Meisterschaft", Slovenian: "Mojstrstvo" },
      Materialism: { German: "Materialismus", Slovenian: "Materializem" },
      "Mental edge": { German: "Mentale Schärfe", Slovenian: "Miselna ostrina" },
      Momentum: { German: "Schwung", Slovenian: "Zagon" },
      Movement: { German: "Bewegung", Slovenian: "Gibanje" },
      "Moving forward": { German: "Vorwärtsbewegung", Slovenian: "Napredovanje" },
      Mystery: { German: "Mysterium", Slovenian: "Skrivnost" },
      // N
      "New approach": { German: "Neuer Ansatz", Slovenian: "Nov pristop" },
      "New love": { German: "Neue Liebe", Slovenian: "Nova ljubezen" },
      "New vision": { German: "Neue Vision", Slovenian: "Nova vizija" },
      Nightmare: { German: "Alptraum", Slovenian: "Nočna mora" },
      Nurture: { German: "Pflege", Slovenian: "Nega" },
      // O
      Options: { German: "Optionen", Slovenian: "Možnosti" },
      Order: { German: "Ordnung", Slovenian: "Red" },
      Overload: { German: "Überlastung", Slovenian: "Preobremenitev" },
      Overthinking: { German: "Überdenken", Slovenian: "Pretirano razmišljanje" },
      // P
      Partnership: { German: "Partnerschaft", Slovenian: "Partnerstvo" },
      Passion: { German: "Leidenschaft", Slovenian: "Strast" },
      Patience: { German: "Geduld", Slovenian: "Potrpežljivost" },
      Pause: { German: "Pause", Slovenian: "Premor" },
      Potential: { German: "Potenzial", Slovenian: "Potencial" },
      Praise: { German: "Lob", Slovenian: "Pohvala" },
      Progress: { German: "Fortschritt", Slovenian: "Napredek" },
      Projection: { German: "Projektion", Slovenian: "Projekcija" },
      Prosperity: { German: "Wohlstand", Slovenian: "Blaginja" },
      "Pure feeling": { German: "Reines Gefühl", Slovenian: "Čisto čustvo" },
      // R
      "Rapid alignment": { German: "Schnelle Ausrichtung", Slovenian: "Hitra uskladitev" },
      Rebirth: { German: "Wiedergeburt", Slovenian: "Preporod" },
      Reciprocity: { German: "Gegenseitigkeit", Slovenian: "Vzajemnost" },
      Recognition: { German: "Anerkennung", Slovenian: "Priznanje" },
      Reflection: { German: "Reflexion", Slovenian: "Razmislek" },
      Release: { German: "Loslassen", Slovenian: "Sprostitev" },
      Relief: { German: "Erleichterung", Slovenian: "Olajšanje" },
      Renewal: { German: "Erneuerung", Slovenian: "Prenova" },
      Resilience: { German: "Widerstandskraft", Slovenian: "Odpornost" },
      Responsibility: { German: "Verantwortung", Slovenian: "Odgovornost" },
      Results: { German: "Ergebnisse", Slovenian: "Rezultati" },
      // S
      Searching: { German: "Suche", Slovenian: "Iskanje" },
      Shadow: { German: "Schatten", Slovenian: "Senca" },
      Sharing: { German: "Teilen", Slovenian: "Deljenje" },
      Shift: { German: "Wandel", Slovenian: "Premik" },
      Silence: { German: "Stille", Slovenian: "Tišina" },
      Skill: { German: "Fähigkeit", Slovenian: "Veščina" },
      Solitude: { German: "Einsamkeit", Slovenian: "Samota" },
      Speed: { German: "Geschwindigkeit", Slovenian: "Hitrost" },
      Stability: { German: "Stabilität", Slovenian: "Stabilnost" },
      Strategy: { German: "Strategie", Slovenian: "Strategija" },
      Study: { German: "Studium", Slovenian: "Študij" },
      "Subconscious awareness": { German: "Unterbewusstes Bewusstsein", Slovenian: "Podzavestno zavedanje" },
      Success: { German: "Erfolg", Slovenian: "Uspeh" },
      Surrender: { German: "Hingabe", Slovenian: "Predaja" },
      Suspension: { German: "Aufhebung", Slovenian: "Prekinitev" },
      Swiftness: { German: "Schnelligkeit", Slovenian: "Hitrost" },
      "System values": { German: "Systemwerte", Slovenian: "Sistemske vrednote" },
      // T
      Teaching: { German: "Lehre", Slovenian: "Poučevanje" },
      Teamwork: { German: "Teamarbeit", Slovenian: "Skupinsko delo" },
      Tradition: { German: "Tradition", Slovenian: "Tradicija" },
      Transition: { German: "Übergang", Slovenian: "Prehod" },
      Travel: { German: "Reise", Slovenian: "Potovanje" },
      Truth: { German: "Wahrheit", Slovenian: "Resnica" },
      "Turning point": { German: "Wendepunkt", Slovenian: "Prelomnica" },
      // U
      "Ultimate joy": { German: "Höchste Freude", Slovenian: "Največje veselje" },
      Union: { German: "Vereinigung", Slovenian: "Združitev" },
      // V
      Victory: { German: "Sieg", Slovenian: "Zmaga" },
      Vision: { German: "Vision", Slovenian: "Vizija" },
      Vitality: { German: "Vitalität", Slovenian: "Vitalnost" },
      // W
      Warmth: { German: "Wärme", Slovenian: "Toplina" },
      Wholeness: { German: "Ganzheit", Slovenian: "Celovitost" },
      Wisdom: { German: "Weisheit", Slovenian: "Modrost" },
      Wonder: { German: "Staunen", Slovenian: "Čudenje" },
      // Y
      Youth: { German: "Jugend", Slovenian: "Mladost" },
    };

    return themes.map((theme) => {
      const translation = themeTranslations[theme]?.[language];
      return translation || theme;
    });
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
