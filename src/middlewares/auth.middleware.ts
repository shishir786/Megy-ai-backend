import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { User } from "../users/schema/user.model.js";
import ApiError from "../utility/api-error.js";
import asyncHandler from "../utility/async-handler.js";
import { JWTPayload } from "../auth/dto/auth.dto.js";

export const verifyJWT = asyncHandler(
  async (req: Request, _res: Response, next: NextFunction) => {
    try {
      const token =
        req.cookies?.accessToken ||
        req.header("Authorization")?.replace("Bearer ", "");

      if (!token) {
        throw new ApiError(401, "Unauthorized access");
      }

      const decoded = jwt.verify(
        token,
        process.env.ACCESS_TOKEN_SECRET,
      ) as JWTPayload;

      const user = await User.findById(decoded._id).select(
        "-password -refreshToken",
      );

      if (!user) {
        throw new ApiError(401, "Invalid access token");
      }

      // Check premium expiry
      if (
        user.isPremiumMember &&
        user.subscriptionStatus !== "active" &&
        user.premiumExpiresAt &&
        user.premiumExpiresAt < new Date()
      ) {
        user.isPremiumMember = false;
        user.subscriptionStatus = "free";
        await user.save();
      }

      req.user = user;
      next();
    } catch (error) {
      throw new ApiError(401, "Unauthorized access");
    }
  },
);
