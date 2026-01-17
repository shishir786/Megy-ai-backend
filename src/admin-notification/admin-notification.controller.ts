import { Request, Response } from "express";
import asyncHandler from "../utility/async-handler.js";
import adminNotificationService from "./admin-notification.service.js";

export const getNotifications = asyncHandler(
  async (req: Request, res: Response) => {
    return await adminNotificationService.getNotifications(
      req.user!._id.toString(),
      req.query,
      res,
    );
  },
);

export const markAllAsRead = asyncHandler(
  async (req: Request, res: Response) => {
    return await adminNotificationService.markAllAsRead(
      req.user!._id.toString(),
      res,
    );
  },
);

export const getUnreadCount = asyncHandler(
  async (req: Request, res: Response) => {
    return await adminNotificationService.getUnreadCount(
      req.user!._id.toString(),
      res,
    );
  },
);
