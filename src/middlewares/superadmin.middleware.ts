import { Request, Response, NextFunction } from "express";
import ApiError from "../utility/api-error.js";
import asyncHandler from "../utility/async-handler.js";
import { IAdmin } from "../admin/schema/admin.interface.js";

export const verifySuperAdmin = asyncHandler(
  async (req: Request, _res: Response, next: NextFunction) => {
    const admin = req.user as IAdmin;

    if (!admin) {
      throw new ApiError(401, "Unauthorized access");
    }

    if (admin.role !== "superadmin") {
      throw new ApiError(
        403,
        "Access denied. Only super admins can perform this action.",
      );
    }

    next();
  },
);
