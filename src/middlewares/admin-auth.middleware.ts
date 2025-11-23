import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { Admin } from "../admin/schema/admin.model.js";
import ApiError from "../utility/api-error.js";
import asyncHandler from "../utility/async-handler.js";
import { AdminJWTPayload } from "../admin/dto/admin.dto.js";

export const verifyAdminJWT = asyncHandler(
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
      ) as AdminJWTPayload;

      const admin = await Admin.findById(decoded._id).select(
        "-password -refreshToken",
      );

      if (!admin) {
        throw new ApiError(401, "Invalid access token");
      }

      req.user = admin;
      next();
    } catch (error) {
      throw new ApiError(401, "Unauthorized access");
    }
  },
);
