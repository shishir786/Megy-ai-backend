import { Request, Response } from "express";
import { OracleService } from "./oracle.service.js";
import { IUser } from "../users/schema/user.interface.js";
import ApiError from "../utility/api-error.js";
import asyncHandler from "../utility/async-handler.js";

const oracleService = new OracleService();

/**
 * POST /api/v1/oracle/chat
 * Main Oracle Wisdom chat endpoint.
 * Accepts multipart/form-data with:
 *   - message (text field, required)
 *   - image (file field, optional)
 *   - audio (file field, optional)
 */
export const chat = asyncHandler(async (req: Request, res: Response) => {
  const user = req.user as IUser;
  if (!user) {
    throw new ApiError(401, "Unauthorized");
  }

  const { message } = req.body || {};

  if (!message || typeof message !== "string" || message.trim().length === 0) {
    throw new ApiError(400, "Message is required");
  }

  console.log(
    `[Oracle Controller] Received message from user ${user._id}: "${message}"`,
  );

  // Extract uploaded files from multer
  const files = req.files as
    | {
        [fieldname: string]: Express.Multer.File[];
      }
    | undefined;

  const imageFile = files?.image?.[0] || null;
  const audioFile = files?.audio?.[0] || null;

  try {
    const result = await oracleService.chat(
      user._id.toString(),
      message.trim(),
      imageFile,
      audioFile,
    );

    console.log(
      `[Oracle Controller] Successfully generated response for user ${user._id}`,
    );

    res.status(200).json({
      success: true,
      data: {
        text: result.text,
        audio: result.audioUrl,
        isSpeaking: result.audioUrl.length > 0,
      },
    });
  } catch (error: any) {
    console.error(
      `[Oracle Controller] ERROR for user ${user._id}:`,
      error.message,
    );
    throw error;
  }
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
