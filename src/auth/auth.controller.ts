import { Request, Response } from "express";
import asyncHandler from "../utility/async-handler.js";
import authService from "./auth.service.js";
import { IUser } from "../users/schema/user.interface.js";

export const testEmail = asyncHandler(async (req: Request, res: Response) => {
  return await authService.testEmailConfiguration(req.body, res);
});

export const registerUser = asyncHandler(
  async (req: Request, res: Response) => {
    return await authService.registerUser(req.body, req.files, res);
  },
);

export const login = asyncHandler(async (req: Request, res: Response) => {
  return await authService.loginUser(req.body, res);
});

export const logout = asyncHandler(async (req: Request, res: Response) => {
  return await authService.logoutUser(req.user!._id, res);
});

export const refreshAccessToken = asyncHandler(
  async (req: Request, res: Response) => {
    return await authService.refreshAccessToken(req.cookies, req.body, res);
  },
);

export const changePassword = asyncHandler(
  async (req: Request, res: Response) => {
    return await authService.changePassword(req.user!._id, req.body, res);
  },
);

export const getCurrentUser = asyncHandler(
  async (req: Request, res: Response) => {
    return await authService.getCurrentUser(req.user! as IUser, res);
  },
);

export const forgotPassword = asyncHandler(
  async (req: Request, res: Response) => {
    return await authService.sendPasswordResetOTP(req.body, res);
  },
);

export const resendOTP = asyncHandler(async (req: Request, res: Response) => {
  return await authService.resendPasswordResetOTP(req.body, res);
});

export const verifyResetOTP = asyncHandler(
  async (req: Request, res: Response) => {
    return await authService.verifyPasswordResetOTP(req.body, res);
  },
);

export const resetPassword = asyncHandler(
  async (req: Request, res: Response) => {
    return await authService.resetPasswordWithToken(
      req.headers,
      req.cookies,
      req.body,
      res,
    );
  },
);
