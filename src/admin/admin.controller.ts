import { Request, Response } from "express";
import asyncHandler from "../utility/async-handler.js";
import adminService from "./admin.service.js";
import { IAdmin } from "./schema/admin.interface.js";

// Auth controllers
export const registerAdmin = asyncHandler(
  async (req: Request, res: Response) => {
    return await adminService.registerAdmin(req.body, req.files, res);
  },
);

export const loginAdmin = asyncHandler(async (req: Request, res: Response) => {
  return await adminService.loginAdmin(req.body, res);
});

export const logoutAdmin = asyncHandler(async (req: Request, res: Response) => {
  return await adminService.logoutAdmin(req.user!._id.toString(), res);
});

export const refreshAccessToken = asyncHandler(
  async (req: Request, res: Response) => {
    return await adminService.refreshAccessToken(req.cookies, req.body, res);
  },
);

export const changePassword = asyncHandler(
  async (req: Request, res: Response) => {
    return await adminService.changePassword(
      req.user!._id.toString(),
      req.body,
      res,
    );
  },
);

export const getCurrentAdmin = asyncHandler(
  async (req: Request, res: Response) => {
    return await adminService.getCurrentAdmin(req.user! as IAdmin, res);
  },
);

export const forgotPassword = asyncHandler(
  async (req: Request, res: Response) => {
    return await adminService.sendPasswordResetOTP(req.body, res);
  },
);

export const resendOTP = asyncHandler(async (req: Request, res: Response) => {
  return await adminService.resendPasswordResetOTP(req.body, res);
});

export const verifyResetOTP = asyncHandler(
  async (req: Request, res: Response) => {
    return await adminService.verifyPasswordResetOTP(req.body, res);
  },
);

export const resetPassword = asyncHandler(
  async (req: Request, res: Response) => {
    return await adminService.resetPasswordWithToken(
      req.headers,
      req.cookies,
      req.body,
      res,
    );
  },
);

// Profile management controllers
export const updateAdmin = asyncHandler(async (req: Request, res: Response) => {
  return await adminService.updateAdmin(
    req.user!._id.toString(),
    req.body,
    res,
  );
});

export const updateAvatar = asyncHandler(
  async (req: Request, res: Response) => {
    return await adminService.updateAvatar(
      req.user!._id.toString(),
      req.file!,
      res,
    );
  },
);

export const deleteAdmin = asyncHandler(async (req: Request, res: Response) => {
  return await adminService.deleteAdmin(String(req.params.id), res);
});

export const editAdmin = asyncHandler(async (req: Request, res: Response) => {
  return await adminService.editAdmin(String(req.params.id), req.body, res);
});

export const allAdmins = asyncHandler(async (_req: Request, res: Response) => {
  return await adminService.getAllAdmins(res);
});
