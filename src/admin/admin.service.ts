import { Response } from "express";
import jwt from "jsonwebtoken";
import { Admin } from "./schema/admin.model.js";
import { IAdmin } from "./schema/admin.interface.js";
import ApiError from "../utility/api-error.js";
import ApiResponse from "../utility/api-response.js";
import fileHandler from "../utility/local-storage.js";
import emailService from "../utility/email-service.js";
import otpService from "../utility/otp-service.js";
import PasswordReset from "../auth/schema/password-reset.model.js";
import adminNotificationService from "../admin-notification/admin-notification.service.js";
import {
  RegisterAdminDTO,
  LoginAdminDTO,
  ChangeAdminPasswordDTO,
  ForgotAdminPasswordDTO,
  VerifyAdminOTPDTO,
  ResetAdminPasswordDTO,
  UpdateAdminDTO,
  EditAdminDTO,
  AdminRefreshTokenPayload,
  AdminResetTokenPayload,
} from "./dto/admin.dto.js";

class AdminService {
  // Generate access and refresh tokens
  async generateAccessAndRefreshToken(
    admin: IAdmin,
  ): Promise<{ accessToken: string; refreshToken: string }> {
    try {
      const accessToken = admin.generateAccessToken();
      const refreshToken = admin.generateRefreshToken();
      admin.refreshToken = refreshToken;
      await admin.save({ validateBeforeSave: false });
      return { accessToken, refreshToken };
    } catch (error) {
      console.error(error);
      throw new ApiError(500, "Could not generate tokens");
    }
  }

  // Cookie options
  getCookieOptions(): {
    httpOnly: boolean;
    secure: boolean;
    sameSite: "strict";
  } {
    return {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
    };
  }

  // Register new admin
  async registerAdmin(
    body: RegisterAdminDTO,
    files: any,
    res: Response,
  ): Promise<Response> {
    const { fullname, email, mobile, password, role } = body;

    if (!fullname || !email || !password) {
      throw new ApiError(400, "Fullname, email and password are required");
    }

    // Check if admin already exists with email or mobile
    const existedAdmin = await Admin.findOne({
      $or: [{ email }, ...(mobile ? [{ mobile }] : [])],
    });

    if (existedAdmin) {
      const field = existedAdmin.email === email ? "email" : "mobile number";
      throw new ApiError(409, `Admin already exists with this ${field}`);
    }

    const avatarFile = files?.avatar?.[0];
    let avatarUrl = "";

    if (avatarFile) {
      const uploadedFile = await fileHandler.uploadFile(
        avatarFile.path,
        avatarFile.mimetype,
      );
      if (!uploadedFile) {
        throw new ApiError(500, "Avatar upload failed");
      }
      avatarUrl = uploadedFile.url;
    }

    const newAdmin = await Admin.create({
      fullname,
      email,
      ...(mobile && { mobile }),
      password,
      avatar: avatarUrl,
      role: role || "admin",
    });

    const createdAdmin = await Admin.findById(newAdmin._id).select(
      "-password -refreshToken",
    );

    if (!createdAdmin) {
      throw new ApiError(500, "Admin creation failed");
    }

    // Notify all admins about new admin registration
    await adminNotificationService.notifyAllAdmins({
      title: "New Admin Created",
      message: `A new admin ${fullname} (${email}) with role "${role || "admin"}" has been created.`,
      type: "admin_created",
      targetAdminId: newAdmin._id.toString(),
    });

    return res
      .status(201)
      .json(
        new ApiResponse(201, createdAdmin, "Admin registered successfully"),
      );
  }

  // Login admin
  async loginAdmin(body: LoginAdminDTO, res: Response): Promise<Response> {
    const { email, password } = body;

    if (!email) {
      throw new ApiError(400, "Email is required");
    }

    if (!password) {
      throw new ApiError(400, "Password is required");
    }

    const admin = await Admin.findOne({ email });

    if (!admin) {
      throw new ApiError(404, "Admin does not exist");
    }

    const isPasswordValid = await admin.isPasswordCorrect(password);
    if (!isPasswordValid) {
      throw new ApiError(401, "Invalid credentials");
    }

    const { accessToken, refreshToken } =
      await this.generateAccessAndRefreshToken(admin);

    const loggedInAdmin = await Admin.findById(admin._id).select(
      "-password -refreshToken",
    );

    // Cookie expiry in milliseconds (from env, defaults: 1 day for access, 10 days for refresh)
    const accessTokenMaxAge =
      Number(process.env.ACCESS_TOKEN_COOKIE_EXPIRY) * 24 * 60 * 60 * 1000;
    const refreshTokenMaxAge =
      Number(process.env.REFRESH_TOKEN_COOKIE_EXPIRY) * 24 * 60 * 60 * 1000;

    const accessTokenOptions = {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict" as const,
      maxAge: accessTokenMaxAge,
    };

    const refreshTokenOptions = {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict" as const,
      maxAge: refreshTokenMaxAge,
    };

    return res
      .status(200)
      .cookie("accessToken", accessToken, accessTokenOptions)
      .cookie("refreshToken", refreshToken, refreshTokenOptions)
      .json(
        new ApiResponse(
          200,
          {
            admin: loggedInAdmin,
            accessToken,
            refreshToken,
          },
          "Admin logged in successfully",
        ),
      );
  }

  // Logout admin
  async logoutAdmin(adminId: string, res: Response): Promise<Response> {
    await Admin.findByIdAndUpdate(
      adminId,
      {
        $unset: {
          refreshToken: 1,
        },
      },
      {
        new: true,
      },
    );

    const options = this.getCookieOptions();

    return res
      .status(200)
      .clearCookie("accessToken", options)
      .clearCookie("refreshToken", options)
      .json(new ApiResponse(200, {}, "Admin logged out successfully"));
  }

  // Refresh access token
  async refreshAccessToken(
    cookies: any,
    body: any,
    res: Response,
  ): Promise<Response> {
    const incomingRefreshToken = cookies.refreshToken || body.refreshToken;

    if (!incomingRefreshToken) {
      throw new ApiError(401, "Unauthorized request");
    }

    try {
      const decodedToken = jwt.verify(
        incomingRefreshToken,
        process.env.REFRESH_TOKEN_SECRET,
      ) as AdminRefreshTokenPayload;

      const admin = await Admin.findById(decodedToken._id);

      if (!admin) {
        throw new ApiError(401, "Invalid refresh token");
      }

      if (!admin.refreshToken) {
        throw new ApiError(
          401,
          "Refresh token has been invalidated. Please login again",
        );
      }

      if (incomingRefreshToken !== admin.refreshToken) {
        throw new ApiError(401, "Refresh token is expired or used");
      }

      const { accessToken, refreshToken: newRefreshToken } =
        await this.generateAccessAndRefreshToken(admin);

      // Cookie expiry in milliseconds (from env, defaults: 1 day for access, 10 days for refresh)
      const accessTokenMaxAge =
        Number(process.env.ACCESS_TOKEN_COOKIE_EXPIRY) * 24 * 60 * 60 * 1000;
      const refreshTokenMaxAge =
        Number(process.env.REFRESH_TOKEN_COOKIE_EXPIRY) * 24 * 60 * 60 * 1000;

      const accessTokenOptions = {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict" as const,
        maxAge: accessTokenMaxAge,
      };

      const refreshTokenOptions = {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict" as const,
        maxAge: refreshTokenMaxAge,
      };

      return res
        .status(200)
        .cookie("accessToken", accessToken, accessTokenOptions)
        .cookie("refreshToken", newRefreshToken, refreshTokenOptions)
        .json(
          new ApiResponse(
            200,
            { accessToken, refreshToken: newRefreshToken },
            "Access token refreshed",
          ),
        );
    } catch (error: any) {
      throw new ApiError(401, error?.message || "Invalid refresh token");
    }
  }

  // Change password
  async changePassword(
    adminId: string,
    body: ChangeAdminPasswordDTO,
    res: Response,
  ): Promise<Response> {
    const { oldPassword, newPassword } = body;

    if (!oldPassword || !newPassword) {
      throw new ApiError(400, "Old password and new password are required");
    }

    const admin = await Admin.findById(adminId);

    if (!admin) {
      throw new ApiError(404, "Admin not found");
    }

    const isPasswordCorrect = await admin.isPasswordCorrect(oldPassword);

    if (!isPasswordCorrect) {
      throw new ApiError(400, "Invalid old password");
    }

    admin.password = newPassword;
    await admin.save({ validateBeforeSave: false });

    return res
      .status(200)
      .json(new ApiResponse(200, {}, "Password changed successfully"));
  }

  // Get current admin
  async getCurrentAdmin(admin: IAdmin, res: Response): Promise<Response> {
    return res
      .status(200)
      .json(new ApiResponse(200, { admin }, "Admin fetched successfully"));
  }

  // Forgot password - send OTP
  async sendPasswordResetOTP(
    body: ForgotAdminPasswordDTO,
    res: Response,
  ): Promise<Response> {
    const { email } = body;

    if (!email) {
      throw new ApiError(400, "Email is required");
    }

    // Find admin
    const admin = await Admin.findOne({ email });

    if (!admin) {
      throw new ApiError(404, "Admin with this email does not exist");
    }

    // Clean expired OTP records
    await PasswordReset.cleanExpiredOTPs();

    // Check for existing active OTP
    const existingOTP = await PasswordReset.findActiveOTP(email);

    if (existingOTP) {
      // Check rate limiting based on existing attempts
      const rateLimit = otpService.validateAttemptRate(
        existingOTP.attempts,
        existingOTP.lastAttempt,
        5,
        15,
      );

      if (!rateLimit.allowed) {
        throw new ApiError(429, rateLimit.message!);
      }
    }

    // Generate new OTP
    const otpData = otpService.generateOTPData(email);

    // Delete any existing OTP for this email and create new one
    await PasswordReset.deleteMany({ email });

    const passwordReset = new PasswordReset({
      email,
      hashedOTP: otpData.hashedOTP,
      otpCreatedAt: otpData.otpCreatedAt,
      otpExpiresAt: otpData.otpExpiresAt,
      attempts: 0,
      isUsed: false,
    });

    await passwordReset.save();

    // Send OTP email
    try {
      await emailService.sendOTPEmail(email, otpData.otp, admin.fullname);

      return res.status(200).json(
        new ApiResponse(
          200,
          {
            email: email,
            expiresIn: "10 minutes",
            message: "OTP sent successfully",
          },
          "Password reset OTP sent to your email",
        ),
      );
    } catch (error) {
      // Remove OTP data if email sending fails
      await PasswordReset.deleteMany({ email });

      console.error("Failed to send OTP email:", error);

      // For testing purposes, return the OTP in the response when email fails
      if (process.env.NODE_ENV !== "production") {
        return res.status(200).json(
          new ApiResponse(
            200,
            {
              email: email,
              expiresIn: "10 minutes",
              message: "Email service failed, but OTP generated for testing",
              testOTP: otpData.otp,
            },
            "Password reset OTP generated (email service failed)",
          ),
        );
      }

      throw new ApiError(500, "Failed to send OTP email. Please try again.");
    }
  }

  // Resend OTP
  async resendPasswordResetOTP(
    body: ForgotAdminPasswordDTO,
    res: Response,
  ): Promise<Response> {
    const { email } = body;

    if (!email) {
      throw new ApiError(400, "Email is required");
    }

    // Find admin
    const admin = await Admin.findOne({ email });

    if (!admin) {
      throw new ApiError(404, "Admin with this email does not exist");
    }

    // Clean expired OTP records
    await PasswordReset.cleanExpiredOTPs();

    // Check for existing active OTP
    const existingOTP = await PasswordReset.findActiveOTP(email);

    if (existingOTP && existingOTP.lastAttempt) {
      // Check rate limiting - allow resend after 1 minute
      const timeSinceLastAttempt =
        Date.now() - existingOTP.lastAttempt.getTime();
      const oneMinute = 60 * 1000;

      if (timeSinceLastAttempt < oneMinute) {
        const waitSeconds = Math.ceil(
          (oneMinute - timeSinceLastAttempt) / 1000,
        );
        throw new ApiError(
          429,
          `Please wait ${waitSeconds} seconds before requesting a new OTP`,
        );
      }
    }

    // Generate new OTP
    const otpData = otpService.generateOTPData(email);

    // Delete any existing OTP for this email and create new one
    await PasswordReset.deleteMany({ email });

    const passwordReset = new PasswordReset({
      email,
      hashedOTP: otpData.hashedOTP,
      otpCreatedAt: otpData.otpCreatedAt,
      otpExpiresAt: otpData.otpExpiresAt,
      attempts: 0,
      isUsed: false,
    });

    await passwordReset.save();

    // Send OTP email
    try {
      await emailService.sendOTPEmail(email, otpData.otp, admin.fullname);

      return res.status(200).json(
        new ApiResponse(
          200,
          {
            email: email,
            expiresIn: "10 minutes",
            message: "OTP resent successfully",
          },
          "Password reset OTP resent to your email",
        ),
      );
    } catch (error) {
      // Remove OTP data if email sending fails
      await PasswordReset.deleteMany({ email });

      console.error("Failed to resend OTP email:", error);

      // For testing purposes, return the OTP in the response when email fails
      if (process.env.NODE_ENV !== "production") {
        return res.status(200).json(
          new ApiResponse(
            200,
            {
              email: email,
              expiresIn: "10 minutes",
              message: "Email service failed, but OTP generated for testing",
              testOTP: otpData.otp,
            },
            "Password reset OTP generated (email service failed)",
          ),
        );
      }

      throw new ApiError(500, "Failed to resend OTP email. Please try again.");
    }
  }

  // Verify OTP
  async verifyPasswordResetOTP(
    body: VerifyAdminOTPDTO,
    res: Response,
  ): Promise<Response> {
    const { otp } = body;

    if (!otp) {
      throw new ApiError(400, "OTP is required");
    }

    // Find the PasswordReset record using OTP
    const activeResets = await PasswordReset.find({
      otpExpiresAt: { $gt: new Date() },
      isUsed: false,
    });

    let validReset = null;

    // Check each active reset to find matching OTP
    for (const reset of activeResets) {
      const isValidOTP = otpService.verifyOTP(
        otp,
        reset.email,
        reset.hashedOTP,
      );
      if (isValidOTP) {
        validReset = reset;
        break;
      }
    }

    if (!validReset) {
      throw new ApiError(400, "Invalid or expired OTP");
    }

    // Find admin using the email from the valid reset
    const admin = await Admin.findOne({ email: validReset.email });

    if (!admin) {
      throw new ApiError(404, "Admin not found");
    }

    // Check rate limiting on the found reset record
    const rateLimit = otpService.validateAttemptRate(
      validReset.attempts,
      validReset.lastAttempt,
      5,
      15,
    );

    if (!rateLimit.allowed) {
      throw new ApiError(429, rateLimit.message!);
    }

    // Update attempt count
    validReset.attempts += 1;
    validReset.lastAttempt = new Date();

    // Mark OTP as used and save
    validReset.isUsed = true;
    await validReset.save();

    // Generate reset token
    const resetTokenPayload: AdminResetTokenPayload = {
      userId: admin._id.toString(),
      email: admin.email,
      purpose: "password-reset",
    };

    const resetToken = jwt.sign(
      resetTokenPayload,
      process.env.RESET_TOKEN_SECRET || process.env.ACCESS_TOKEN_SECRET,
      { expiresIn: "10m" },
    );

    // Store reset token in cookie for 10 minutes
    const resetTokenOptions = {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict" as const,
      maxAge: 10 * 60 * 1000, // 10 minutes in milliseconds
    };

    return res
      .status(200)
      .cookie("resetToken", resetToken, resetTokenOptions)
      .json(
        new ApiResponse(
          200,
          {
            resetToken,
            expiresIn: "10 minutes",
            message: "OTP verified successfully",
          },
          "OTP verified. You can now reset your password.",
        ),
      );
  }

  // Reset password with token
  async resetPasswordWithToken(
    headers: any,
    cookies: any,
    body: ResetAdminPasswordDTO,
    res: Response,
  ): Promise<Response> {
    const { newPassword, confirmPassword } = body;

    // Extract reset token from Authorization header or cookies
    let resetToken: string | undefined;

    const authHeader = headers.authorization;
    if (authHeader && authHeader.startsWith("Bearer ")) {
      resetToken = authHeader.substring(7);
    } else if (cookies.resetToken) {
      resetToken = cookies.resetToken;
    }

    if (!resetToken) {
      throw new ApiError(
        401,
        "Reset token is required in Authorization header or cookies",
      );
    }

    if (!newPassword || !confirmPassword) {
      throw new ApiError(400, "New password and confirm password are required");
    }

    if (newPassword !== confirmPassword) {
      throw new ApiError(400, "New password and confirm password do not match");
    }

    if (newPassword.length < 6) {
      throw new ApiError(400, "Password must be at least 6 characters long");
    }

    // Verify reset token
    let decoded: AdminResetTokenPayload;
    try {
      decoded = jwt.verify(
        resetToken,
        process.env.RESET_TOKEN_SECRET || process.env.ACCESS_TOKEN_SECRET,
      ) as AdminResetTokenPayload;
    } catch (error) {
      throw new ApiError(401, "Invalid or expired reset token");
    }

    if (decoded.purpose !== "password-reset") {
      throw new ApiError(401, "Invalid reset token");
    }

    // Find admin
    const admin = await Admin.findById(decoded.userId);

    if (!admin) {
      throw new ApiError(404, "Admin not found");
    }

    // Update password
    admin.password = newPassword;
    admin.refreshToken = undefined;
    await admin.save();

    // Send confirmation email
    try {
      await emailService.sendPasswordResetConfirmation(
        admin.email,
        admin.fullname,
      );
    } catch (error) {
      console.error("Failed to send confirmation email:", error);
    }

    // Clear reset token cookie
    const options = this.getCookieOptions();

    return res
      .status(200)
      .clearCookie("resetToken", options)
      .json(
        new ApiResponse(
          200,
          { message: "Password reset successful" },
          "Password has been reset successfully. Please login with your new password.",
        ),
      );
  }

  // Update admin profile
  async updateAdmin(
    adminId: string,
    body: UpdateAdminDTO,
    res: Response,
  ): Promise<Response> {
    const { fullname, mobile } = body;

    if (!(fullname || mobile)) {
      throw new ApiError(400, "Please provide fullname or mobile");
    }

    // Build update object
    const updateData: any = {};

    if (fullname) updateData.fullname = fullname;
    if (mobile) updateData.mobile = mobile;

    const admin = await Admin.findByIdAndUpdate(
      adminId,
      { $set: updateData },
      { new: true },
    ).select("-password -refreshToken");

    return res
      .status(200)
      .json(new ApiResponse(200, admin, "Admin updated successfully"));
  }

  // Update avatar
  async updateAvatar(
    adminId: string,
    file: Express.Multer.File,
    res: Response,
  ): Promise<Response> {
    if (!file) {
      throw new ApiError(400, "Avatar file is required");
    }

    const uploadedFile = await fileHandler.uploadFile(file.path, file.mimetype);

    if (!uploadedFile) {
      throw new ApiError(400, "Avatar upload failed");
    }

    // Delete old avatar if exists
    const currentAdmin = await Admin.findById(adminId);
    if (currentAdmin && currentAdmin.avatar) {
      await fileHandler.deleteFile(currentAdmin.avatar);
    }

    const admin = await Admin.findByIdAndUpdate(
      adminId,
      { $set: { avatar: uploadedFile.url } },
      { new: true },
    ).select("-password");

    return res.status(200).json(new ApiResponse(200, admin, "Avatar updated"));
  }

  // Delete admin
  async deleteAdmin(adminId: string, res: Response): Promise<Response> {
    const admin = await Admin.findByIdAndDelete(adminId);

    if (!admin) {
      throw new ApiError(404, "Admin not found");
    }

    // Delete avatar if exists
    if (admin.avatar) {
      await fileHandler.deleteFile(admin.avatar);
    }

    // Notify all admins about admin deletion
    await adminNotificationService.notifyAllAdmins({
      title: "Admin Deleted",
      message: `Admin ${admin.fullname} (${admin.email}) with role "${admin.role}" has been deleted.`,
      type: "admin_deleted",
      targetAdminId: adminId,
    });

    return res
      .status(200)
      .json(new ApiResponse(200, {}, "Admin deleted successfully"));
  }

  // Edit admin (Super Admin only)
  async editAdmin(
    adminId: string,
    body: EditAdminDTO,
    res: Response,
  ): Promise<Response> {
    const { fullname, mobile, role, isBlocked } = body;

    if (!adminId) {
      throw new ApiError(400, "Admin ID is required");
    }

    // Check if admin exists
    const targetAdmin = await Admin.findById(adminId);
    if (!targetAdmin) {
      throw new ApiError(404, "Admin not found");
    }

    // Build update object
    const updateData: any = {};

    if (fullname) updateData.fullname = fullname;

    if (mobile) {
      // Check if mobile is already in use by another admin
      const existingAdmin = await Admin.findOne({
        mobile,
        _id: { $ne: adminId },
      });
      if (existingAdmin) {
        throw new ApiError(
          409,
          "Mobile number already in use by another admin",
        );
      }
      updateData.mobile = mobile;
    }

    if (role) updateData.role = role;
    if (typeof isBlocked === "boolean") updateData.isBlocked = isBlocked;

    const updatedAdmin = await Admin.findByIdAndUpdate(
      adminId,
      { $set: updateData },
      { new: true },
    ).select("-password -refreshToken");

    return res
      .status(200)
      .json(new ApiResponse(200, updatedAdmin, "Admin updated successfully"));
  }

  // Get all admins
  async getAllAdmins(res: Response): Promise<Response> {
    const admins = await Admin.find().select("-password -refreshToken");

    return res
      .status(200)
      .json(new ApiResponse(200, admins, "Admins fetched successfully"));
  }
}

export default new AdminService();
