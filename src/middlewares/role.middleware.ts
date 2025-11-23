import { Request, Response, NextFunction } from "express";
import ApiError from "../utility/api-error.js";
import asyncHandler from "../utility/async-handler.js";

/**
 * Middleware to check if the authenticated user is a regular user
 */
export const requireUser = asyncHandler(
  async (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      throw new ApiError(401, "Authentication required");
    }

    if (req.user.role !== "user") {
      throw new ApiError(403, "User access required");
    }

    next();
  },
);

/**
 * Middleware to check if the authenticated user is an admin
 */
export const requireAdmin = asyncHandler(
  async (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      throw new ApiError(401, "Authentication required");
    }

    if (req.user.role !== "admin") {
      throw new ApiError(403, "Admin access required");
    }

    next();
  },
);

/**
 * Middleware to check if the user is authenticated
 */
export const requireAuthenticated = asyncHandler(
  async (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      throw new ApiError(401, "Authentication required");
    }

    next();
  },
);
