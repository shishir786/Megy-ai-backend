import { Request, Response } from "express";
import { OracleService } from "./oracle.service.js";
import { IUser } from "../users/schema/user.interface.js";
import ApiError from "../utility/api-error.js";
import asyncHandler from "../utility/async-handler.js";

const oracleService = new OracleService();

/**
 * POST /api/v1/oracle/chat
 * Main Oracle Wisdom chat endpoint.
 */
export const chat = asyncHandler(async (req: Request, res: Response) => {
  const user = req.user as IUser;
  if (!user) {
    throw new ApiError(401, "Unauthorized");
  }

  const { message, image } = req.body;

  if (!message || typeof message !== "string" || message.trim().length === 0) {
    throw new ApiError(400, "Message is required");
  }

  const result = await oracleService.chat(
    user._id.toString(),
    message.trim(),
    image,
  );

  res.status(200).json({
    success: true,
    data: {
      text: result.text,
      audio: result.audio,
      isSpeaking: result.audio.length > 0,
    },
  });
});

/**
 * GET /api/v1/oracle/history
 * Fetch chat history for the current user.
 */
export const getHistory = asyncHandler(async (req: Request, res: Response) => {
  const user = req.user as IUser;
  if (!user) {
    throw new ApiError(401, "Unauthorized");
  }

  const messages = await oracleService.getHistory(user._id.toString());

  res.status(200).json({
    success: true,
    data: { messages },
  });
});

/**
 * DELETE /api/v1/oracle/history
 * Clear chat history for the current user.
 */
export const clearHistory = asyncHandler(
  async (req: Request, res: Response) => {
    const user = req.user as IUser;
    if (!user) {
      throw new ApiError(401, "Unauthorized");
    }

    await oracleService.clearHistory(user._id.toString());

    res.status(200).json({
      success: true,
      data: { message: "Chat history cleared" },
    });
  },
);
