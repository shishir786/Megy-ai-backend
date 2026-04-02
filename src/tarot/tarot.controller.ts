import { Request, Response } from "express";
import ApiResponse from "../utility/api-response.js";
import asyncHandler from "../utility/async-handler.js";
import { TarotService } from "./tarot.service.js";

export class TarotController {
  /**
   * Draw a free card (once per day)
   * POST /tarot/draw-free-card
   */
  static drawFreeCard = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user?._id?.toString();

    if (!userId) {
      return res.status(401).json(new ApiResponse(401, null, "Unauthorized"));
    }

    const result = await TarotService.drawFreeCard(userId);

    return res
      .status(200)
      .json(
        new ApiResponse(
          200,
          result,
          result.canDrawAgain
            ? "Card drawn successfully"
            : "Card drawn. You can draw again tomorrow",
        ),
      );
  });

  /**
   * Draw a three-card spread (Premium)
   * POST /tarot/spread/three-card
   */
  static drawThreeCardSpread = asyncHandler(
    async (req: Request, res: Response) => {
      const userId = req.user?._id?.toString();

      if (!userId) {
        return res.status(401).json(new ApiResponse(401, null, "Unauthorized"));
      }

      const result = await TarotService.drawSpread(userId, "three_card");

      return res
        .status(200)
        .json(
          new ApiResponse(200, result, "Three-Card Spread drawn successfully"),
        );
    },
  );

  /**
   * Draw a Celtic Cross spread (Premium)
   * POST /tarot/spread/celtic-cross
   */
  static drawCelticCross = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user?._id?.toString();

    if (!userId) {
      return res.status(401).json(new ApiResponse(401, null, "Unauthorized"));
    }

    const result = await TarotService.drawSpread(userId, "celtic_cross");

    return res
      .status(200)
      .json(
        new ApiResponse(200, result, "Celtic Cross Spread drawn successfully"),
      );
  });

  /**
   * Draw a Relationship spread (Premium)
   * POST /tarot/spread/relationship
   */
  static drawRelationshipSpread = asyncHandler(
    async (req: Request, res: Response) => {
      const userId = req.user?._id?.toString();

      if (!userId) {
        return res.status(401).json(new ApiResponse(401, null, "Unauthorized"));
      }

      const result = await TarotService.drawSpread(
        userId,
        "relationship_spread",
      );

      return res
        .status(200)
        .json(
          new ApiResponse(
            200,
            result,
            "Relationship Spread drawn successfully",
          ),
        );
    },
  );

  /**
   * Draw a Career Path spread (Premium)
   * POST /tarot/spread/career-path
   */
  static drawCareerPathSpread = asyncHandler(
    async (req: Request, res: Response) => {
      const userId = req.user?._id?.toString();

      if (!userId) {
        return res.status(401).json(new ApiResponse(401, null, "Unauthorized"));
      }

      const result = await TarotService.drawSpread(userId, "career_path");

      return res
        .status(200)
        .json(
          new ApiResponse(200, result, "Career Path Spread drawn successfully"),
        );
    },
  );

  /**
   * Get all cards
   * GET /tarot/cards
   */
  static getAllCards = asyncHandler(async (_req: Request, res: Response) => {
    const cards = await TarotService.getAllCards();

    return res
      .status(200)
      .json(new ApiResponse(200, cards, `Retrieved ${cards.length} cards`));
  });

  /**
   * Get card by code
   * GET /tarot/cards/:code
   */
  static getCardByCode = asyncHandler(async (req: Request, res: Response) => {
    const { code } = req.params;
    const card = await TarotService.getCardByCode(String(code));

    return res.status(200).json(new ApiResponse(200, card, "Card retrieved"));
  });

  /**
   * Get user's reading history
   * GET /tarot/readings
   */
  static getUserReadings = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user?._id?.toString();
    const { limit = 10 } = req.query;

    if (!userId) {
      return res.status(401).json(new ApiResponse(401, null, "Unauthorized"));
    }

    const readings = await TarotService.getUserReadings(
      userId,
      parseInt(limit as string),
    );

    return res
      .status(200)
      .json(new ApiResponse(200, readings, "Readings retrieved successfully"));
  });

  /**
   * Get specific reading
   * GET /tarot/readings/:readingId
   */
  static getReadingById = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user?._id?.toString();
    const { readingId } = req.params;

    if (!userId) {
      return res.status(401).json(new ApiResponse(401, null, "Unauthorized"));
    }

    const reading = await TarotService.getReadingById(
      String(readingId),
      userId,
    );

    return res
      .status(200)
      .json(new ApiResponse(200, reading, "Reading retrieved successfully"));
  });
}
