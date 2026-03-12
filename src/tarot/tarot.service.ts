import {
  TarotCard,
  TarotReading,
  FreeDraw,
} from "./schema/tarot-card.model.js";
import { ICardReading } from "./schema/tarot-card.interface.js";
import { CardReadingDTO, FreeDrawResponseDTO } from "./dto/tarot.dto.js";
import ApiError from "../utility/api-error.js";
import { User } from "../users/schema/user.model.js";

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

      // Check if user can draw again
      let freeDraw = await FreeDraw.findOne({ userId });

      if (freeDraw) {
        const now = new Date();
        const lastDraw = new Date(freeDraw.lastDrawDate);
        const nextDrawTime = new Date(lastDraw.getTime() + 24 * 60 * 60 * 1000); // 24 hours

        if (now < nextDrawTime) {
          // Still in cooldown - return existing reading with image path
          const imagePath = cardNameToImagePath(freeDraw.cardName);
          return new FreeDrawResponseDTO(
            new CardReadingDTO(
              freeDraw.cardCode,
              freeDraw.cardName,
              imagePath,
              freeDraw.reading.personalMessage,
              freeDraw.reading.energeticInsight,
              freeDraw.reading.actionGuidance,
              freeDraw.reading.hiddenPattern,
              [], // themes
              freeDraw.reading.position,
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
      const cardReading = this.generateDynamicReading(card);

      // Update or create FreeDraw record
      if (freeDraw) {
        freeDraw.lastDrawDate = new Date();
        freeDraw.cardCode = card.code;
        freeDraw.cardName = card.name;
        freeDraw.reading = cardReading;
        freeDraw.canDrawAgain = false;
        freeDraw.nextDrawTime = new Date(
          new Date().getTime() + 24 * 60 * 60 * 1000,
        );
        await freeDraw.save();
      } else {
        freeDraw = await FreeDraw.create({
          userId,
          lastDrawDate: new Date(),
          cardCode: card.code,
          cardName: card.name,
          reading: cardReading,
          canDrawAgain: false,
          nextDrawTime: new Date(new Date().getTime() + 24 * 60 * 60 * 1000),
        });
      }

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
          card.keyThemes,
        ),
        false,
        new Date(new Date().getTime() + 24 * 60 * 60 * 1000),
      );
    } catch (error) {
      throw error;
    }
  }

  /**
   * Draw cards for premium spreads
   */
  static async drawSpread(
    userId: string,
    spreadType:
      | "three_card"
      | "celtic_cross"
      | "relationship_spread"
      | "career_path",
  ) {
    try {
      // Check user and premium status
      const user = await User.findById(userId);
      if (!user) {
        throw new ApiError(404, "User not found");
      }

      if (!user.isPremiumMember) {
        throw new ApiError(403, "Premium membership required for this spread");
      }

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
      const readings: ICardReading[] = randomCards.map((card, index) => {
        const position = this.getPositionForCard(spreadType, index);
        return this.generateDynamicReading(card, position);
      });

      // Save reading to database
      const tarotReading = await TarotReading.create({
        userId,
        cards: randomCards.map((c) => c.code),
        spreadType,
        readings,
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
          keyThemes: card.keyThemes,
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
        spreadType,
        cardImages,
        cards: cardsWithReadings,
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
  private static getPositionForCard(spreadType: string, index: number): string {
    switch (spreadType) {
      case "three_card":
        return (
          ["Past Influence", "Present Situation", "Future Outcome"][index] ||
          `Position ${index + 1}`
        );

      case "celtic_cross":
        return (
          [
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
          ][index] || `Position ${index + 1}`
        );

      case "relationship_spread":
        return (
          ["You", "Partner", "The Relationship", "Challenge", "Potential"][
            index
          ] || `Position ${index + 1}`
        );

      case "career_path":
        return (
          ["Current Situation", "Challenge", "Opportunity", "Outcome"][index] ||
          `Position ${index + 1}`
        );

      default:
        return `Position ${index + 1}`;
    }
  }

  /**
   * Generate dynamic reading based on card, user, and context
   */
  private static generateDynamicReading(
    card: any,
    position?: string,
  ): ICardReading {
    // Get random templates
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

    return {
      cardCode: card.code,
      cardName: card.name,
      position,
      personalMessage,
      energeticInsight,
      actionGuidance,
      hiddenPattern,
    };
  }

  /**
   * Adapt reading based on card meaning, user context, and reading type
   */
  private static adaptReadingToContext(
    card: any,
    position?: string,
    readingType: string = "personal",
  ): string {
    const baseMessage = card.foundationalGuidance;
    const coreMeaning = card.coreMeaning;

    let adapted = "";

    switch (readingType) {
      case "personal":
        adapted = `${baseMessage} In your current situation, this suggests ${coreMeaning.toLowerCase()} is taking form.`;
        if (position) {
          adapted = `${position}: ${baseMessage} ${coreMeaning.toLowerCase()} is manifesting in this area.`;
        }
        break;

      case "insight":
        adapted = `The deeper pattern here shows that ${coreMeaning.toLowerCase()}. This is your invitation to recognize this truth now.`;
        break;

      case "action":
        adapted = `Align your next steps with ${baseMessage.toLowerCase()}. This energy invites you to lean into ${coreMeaning.toLowerCase()}.`;
        break;

      case "pattern":
        adapted = `Beyond what meets the eye: ${coreMeaning.toLowerCase()} operates as an invisible current. Acknowledging this accelerates your growth.`;
        break;

      default:
        adapted = baseMessage;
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
      const readings = await TarotReading.find({ userId })
        .sort({ createdAt: -1 })
        .limit(limit)
        .lean();

      return readings;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get specific reading by ID
   */
  static async getReadingById(readingId: string, userId: string) {
    try {
      const reading = await TarotReading.findOne({
        _id: readingId,
        userId,
      });

      if (!reading) {
        throw new ApiError(404, "Reading not found");
      }

      return reading;
    } catch (error) {
      throw error;
    }
  }
}
