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

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_API_URL =
  "https://generativelanguage.googleapis.com/v1/models/gemini-2.5-pro:generateContent";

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
          // Still in cooldown - return existing reading with image path
          const baseReading: ICardReading = {
            cardCode: freeDraw.cardCode,
            cardName: freeDraw.cardName,
            position: freeDraw.reading.position,
            personalMessage: freeDraw.reading.personalMessage,
            energeticInsight: freeDraw.reading.energeticInsight,
            actionGuidance: freeDraw.reading.actionGuidance,
            hiddenPattern: freeDraw.reading.hiddenPattern,
          };

          const cardMeta = await TarotCard.findOne({ code: freeDraw.cardCode })
            .select("keyThemes")
            .lean();
          const keyThemes = cardMeta?.keyThemes || [];

          const localizedReading =
            userLanguage === "English"
              ? baseReading
              : await this.localizeReadingWithAI(
                  baseReading,
                  userLanguage,
                  keyThemes,
                );

          const imagePath = cardNameToImagePath(freeDraw.cardName);
          return new FreeDrawResponseDTO(
            new CardReadingDTO(
              freeDraw.cardCode,
              freeDraw.cardName,
              imagePath,
              localizedReading.personalMessage,
              localizedReading.energeticInsight,
              localizedReading.actionGuidance,
              localizedReading.hiddenPattern,
              (localizedReading as any).keyThemes || keyThemes,
              localizedReading.position,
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
          canDrawAgain: false,
          nextDrawTime: this.getNextUtcMidnight(now),
        });
      }

      const now = new Date();

      const imagePath = cardNameToImagePath(card.name);
      return new FreeDrawResponseDTO(
        new CardReadingDTO(
          card.code,
          card.name,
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
        return {
          code: card.code,
          name: card.name,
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

  private static ensureMandatoryFooter(text: string): string {
    const normalized = this.normalizeUnifiedNarrative(text || "");
    const footerRegex = new RegExp(
      `${MANDATORY_SLOVENIAN_FOOTER.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
      "i",
    );

    if (footerRegex.test(normalized)) {
      return normalized;
    }

    return this.ensureSentenceBoundary(
      `${normalized} ${MANDATORY_SLOVENIAN_FOOTER}`.trim(),
    );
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
      .map((card) => card.name)
      .filter(Boolean);

    if (language === "German") {
      return {
        spreadNarrative: `${topCards[0] || "Prva karta"} sproži gibanje, ki te prisili, da pogledaš resnici v oči, hkrati pa ${topCards[1] || "druga karta"} razkrije, kje se čustvena napetost zlomi ali preoblikuje, kar vodi v vpliv ${topCards[2] || "tretje karte"}, kjer se pokaže konkretna smer razpleta.`,
        finalPrediction:
          "V naslednjem obdobju bo odločilen trenutek prišel tam, kjer si do zdaj odlašal_a z iskrenim odgovorom; ko ga izbereš, se bo razmerje sil hitro prevesilo v tvoj prid.",
        finalAdvice:
          "Ne išči popolnega trenutka, temveč izberi en pogumen, konkreten korak še danes, zato da energija ne obstane v dvomu, ampak se prevede v dejanje.",
        unifiedInterpretation: this.composeUnifiedInterpretation(
          `${topCards[0] || "Prva karta"} sproži gibanje, ki te prisili, da pogledaš resnici v oči, hkrati pa ${topCards[1] || "druga karta"} razkrije, kje se čustvena napetost zlomi ali preoblikuje, kar vodi v vpliv ${topCards[2] || "tretje karte"}, kjer se pokaže konkretna smer razpleta.`,
          "V naslednjem obdobju bo odločilen trenutek prišel tam, kjer si do zdaj odlašal_a z iskrenim odgovorom; ko ga izbereš, se bo razmerje sil hitro prevesilo v tvoj prid.",
          "Ne išči popolnega trenutka, temveč izberi en pogumen, konkreten korak še danes, zato da energija ne obstane v dvomu, ampak se prevede v dejanje.",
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
      spreadNarrative: `${topCards[0] || "Prva karta"} začne premik, ${topCards[1] || "druga karta"} poglobi povezavo in razkrije jedro napetosti, ${topCards[2] || "tretja karta"} pa pokaže, kam se bo tok obrnil, če ostaneš zvest_a svoji resnici.`,
      finalPrediction:
        "Dogodek, ki ga pričakuješ, se bo razpletel hitreje, kot se zdi, toda izid bo odvisen od tega, ali boš izbral_a pogum pred odlašanjem.",
      finalAdvice:
        "Ne razlagaj svoje intuicije drugim, najprej ji sledi sam_a, saj bo en jasen korak zdaj preprečil dolgotrajno notranjo razcepljenost pozneje.",
      unifiedInterpretation: this.composeUnifiedInterpretation(
        `${topCards[0] || "Prva karta"} začne premik, ${topCards[1] || "druga karta"} poglobi povezavo in razkrije jedro napetosti, ${topCards[2] || "tretja karta"} pa pokaže, kam se bo tok obrnil, če ostaneš zvest_a svoji resnici.`,
        "Dogodek, ki ga pričakuješ, se bo razpletel hitreje, kot se zdi, toda izid bo odvisen od tega, ali boš izbral_a pogum pred odlašanjem.",
        "Ne razlagaj svoje intuicije drugim, najprej ji sledi sam_a, saj bo en jasen korak zdaj preprečil dolgotrajno notranjo razcepljenost pozneje.",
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

    const spreadData = cards.map((card, index) => ({
      position:
        readings[index]?.position || this.getPositionFallback(index, language),
      cardName: card.name,
    }));

    const journey = {
      movement: spreadData[0] || null,
      connection: spreadData[1] || null,
      outcome: spreadData[2] || null,
      additionalInfluences: spreadData.slice(3),
    };

    const prompt = `SYSTEM INSTRUCTIONS:
  ${TAROT_SYSTEM_INSTRUCTION}

  Ustvari premium tarot prerokbo za uporabnika.

Izhod mora biti v slovenščini in mora zveneti kot osebno, čustveno in mistično svetovanje.
Poudari konkreten kontekst kart, brez generičnih fraz in brez ponavljanja.

Vrni IZKLJUČNO JSON, brez markdowna:
{
  "spreadNarrative": "",
  "finalPrediction": "",
  "finalAdvice": "",
  "unifiedInterpretation": ""
}

Pravila vsebine:
- Besedilo naj bo osebno in naj neposredno nagovarja uporabnika.
- Zgodba mora teči kot enoten lok: gibanje -> povezava -> izid.
- Ne uporabljaj točk, seznamov, številk, ali oznak tipa "Karta 1".
- Izogni se praznim abstraktnim frazam brez konteksta.
- unifiedInterpretation mora biti en sam tekoč odstavek, ki se zaključi z: "${MANDATORY_SLOVENIAN_FOOTER}".

Kontekst:
- Razpored: ${this.getSpreadLabel(spreadType, language)}
- Potovanje: ${JSON.stringify(journey)}
`;

    try {
      const response = await axios.post(
        `${GEMINI_API_URL}?key=${GEMINI_API_KEY}`,
        {
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.7,
            topP: 0.9,
            topK: 40,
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

      const finalUnified = this.ensureMandatoryFooter(unifiedInterpretation);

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

    let adapted = "";

    switch (readingType) {
      case "personal":
        adapted = `In your current situation, ${energy} is becoming active and shaping the emotional tone of this phase.`;
        if (position) {
          adapted = `${position}: ${energy} is manifesting clearly in this area of your life.`;
        }
        break;

      case "insight":
        adapted = `At a deeper level, ${energy} reveals what is driving events beneath the surface and invites conscious awareness.`;
        break;

      case "action":
        adapted = `Align your next steps with ${energy}, choosing clear and grounded action over impulsive reactions.`;
        break;

      case "pattern":
        adapted = `Beyond what meets the eye, ${energy} operates as an invisible current; naming it clearly accelerates your growth.`;
        break;

      default:
        adapted = `The message of ${cardName} is active in your current cycle.`;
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
        ),
      };
    } catch (error) {
      throw error;
    }
  }
}
