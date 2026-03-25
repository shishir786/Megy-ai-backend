import { Request, Response } from "express";
import asyncHandler from "../utility/async-handler.js";
import userService from "./user.service.js";
import { IUser } from "./schema/user.interface.js";

// User endpoints
export const currentUser = asyncHandler(async (req: Request, res: Response) => {
  return await userService.getCurrentUser(req.user! as IUser, res);
});

export const updateUser = asyncHandler(async (req: Request, res: Response) => {
  return await userService.updateUser(
    (req.user! as IUser)._id.toString(),
    req.body,
    res,
  );
});

export const updateAvatar = asyncHandler(
  async (req: Request, res: Response) => {
    return await userService.updateAvatar(
      (req.user! as IUser)._id.toString(),
      req.file!,
      res,
    );
  },
);

export const deleteUser = asyncHandler(async (req: Request, res: Response) => {
  return await userService.deleteUser((req.user! as IUser)._id.toString(), res);
});

// Admin endpoints
export const getAllUsers = asyncHandler(async (req: Request, res: Response) => {
  return await userService.getAllUsers(req.query, res);
});

export const getBlockedUsers = asyncHandler(
  async (req: Request, res: Response) => {
    return await userService.getBlockedUsers(req.query, res);
  },
);

export const getUserById = asyncHandler(async (req: Request, res: Response) => {
  return await userService.getUserById(String(req.params.id), res);
});

export const searchUsers = asyncHandler(async (req: Request, res: Response) => {
  return await userService.searchUsers(req.query.query as string, res);
});

export const deleteUserById = asyncHandler(
  async (req: Request, res: Response) => {
    return await userService.deleteUserById(String(req.params.id), res);
  },
);

export const getTotalUsers = asyncHandler(
  async (_req: Request, res: Response) => {
    return await userService.getTotalUsers(res);
  },
);

export const exportUsers = asyncHandler(
  async (_req: Request, res: Response) => {
    return await userService.exportUsers(res);
  },
);

export const getUserGrowth = asyncHandler(
  async (req: Request, res: Response) => {
    return await userService.getUserGrowth(req.query, res);
  },
);

export const blockUser = asyncHandler(async (req: Request, res: Response) => {
  return await userService.blockUser(String(req.params.id), res);
});

export const unblockUser = asyncHandler(async (req: Request, res: Response) => {
  return await userService.unblockUser(String(req.params.id), res);
});
