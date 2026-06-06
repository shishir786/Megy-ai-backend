import { Response } from "express";
import jwt from "jsonwebtoken";
import { User } from "../users/schema/user.model.js";
import { IUser } from "../users/schema/user.interface.js";
import ApiError from "../utility/api-error.js";
import ApiResponse from "../utility/api-response.js";
import fileHandler from "../utility/local-storage.js";
import emailService from "../utility/email-service.js";
import otpService from "../utility/otp-service.js";
import PasswordReset from "./schema/password-reset.model.js";
import { SignupOTP } from "./schema/signup-otp.model.js";
import adminNotificationService from "../admin-notification/admin-notification.service.js";
import {
  RegisterUserDTO,
  LoginUserDTO,
  ChangePasswordDTO,
  ForgotPasswordDTO,
  VerifyOTPDTO,
  ResetPasswordDTO,
  TestEmailDTO,
  RefreshTokenPayload,
  ResetTokenPayload,
} from "./dto/auth.dto.js";

class AuthService {
  // Generate access and refresh tokens
  async generateAccessAndRefreshToken(
    user: IUser,
  ): Promise<{ accessToken: string; refreshToken: string }> {
    try {
      const accessToken = user.generateAccessToken();
      const refreshToken = user.generateRefreshToken();
      user.refreshToken = refreshToken;
      await user.save({ validateBeforeSave: false });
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

  // Test email configuration
  async testEmailConfiguration(
    body: TestEmailDTO,
    res: Response,
  ): Promise<Response> {
    const { email } = body;

    if (!email) {
      throw new ApiError(400, "Email address is required for testing");
    }

    // Test connection first
    const connectionTest = await emailService.testConnection();
    if (!connectionTest.success) {
      throw new ApiError(
        500,
        `Email service not configured properly: ${connectionTest.error}`,
      );
    }

    // Send test email
    const emailTest = await emailService.sendTestEmail(email);
    if (!emailTest.success) {
      throw new ApiError(500, `Failed to send test email: ${emailTest.error}`);
    }

    return res
      .status(200)
      .json(
        new ApiResponse(
          200,
          { messageId: emailTest.messageId },
          `Test email sent successfully to ${email}`,
        ),
      );
  }

  // Register new user
  async registerUser(
    body: RegisterUserDTO,
    files: any,
    res: Response,
  ): Promise<Response> {
    const { firstName, lastName, email, mobile, password, language } = body;

    if (
      !firstName ||
      !lastName ||
      !email ||
      !mobile ||
      !password ||
      !language
    ) {
      throw new ApiError(400, "All fields are required, including language");
    }

    // Concatenate firstName and lastName to create fullname
    const fullname = `${firstName} ${lastName}`;

    // Check if user already exists with email or mobile
    const existedUser = await User.findOne({
      $or: [{ email }, { mobile }],
    });

    if (existedUser) {
      const field = existedUser.email === email ? "email" : "mobile number";
      throw new ApiError(409, `User already exists with this ${field}`);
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

    const newUser = await User.create({
      fullname,
      email,
      mobile,
      password,
      avatar: avatarUrl,
      role: "user",
      language,
      isPremiumMember: true,
      premiumExpiresAt: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000), // 5 days from now
    });

    const createdUser = await User.findById(newUser._id).select(
      "-password -refreshToken",
    );

    if (!createdUser) {
      throw new ApiError(500, "User creation failed");
    }

    // Notify all admins about new user registration
    await adminNotificationService.notifyAllAdmins({
      title: "New User Registered",
      message: `A new user ${fullname} (${email}) has registered on the platform.`,
      type: "user_registered",
      userId: newUser._id.toString(),
    });

    return res
      .status(201)
      .json(new ApiResponse(201, createdUser, "User registered successfully"));
  }

  // Login user
  async loginUser(body: LoginUserDTO, res: Response): Promise<Response> {
    const { email, password } = body;

    if (!email) {
      throw new ApiError(400, "Email is required");
    }

    if (!password) {
      throw new ApiError(400, "Password is required");
    }

    const user = await User.findOne({ email });

    if (!user) {
      throw new ApiError(404, "User does not exist");
    }

    const isPasswordValid = await user.isPasswordCorrect(password);
    if (!isPasswordValid) {
      throw new ApiError(401, "Invalid credentials");
    }

    // Check if email is verified
    if (!user.isEmailVerified) {
      throw new ApiError(
        403,
        "Please verify your email before logging in. Check your inbox for the verification OTP.",
      );
    }

    const { accessToken, refreshToken } =
      await this.generateAccessAndRefreshToken(user);

    const loggedInUser = await User.findById(user._id).select(
      "-password -refreshToken",
    );

    // Cookie expiry in milliseconds (from env, defaults: 1 day for access, 10 days for refresh)
    const accessTokenMaxAge =
      Number(process.env.ACCESS_TOKEN_COOKIE_EXPIRY || 1) * 24 * 60 * 60 * 1000;
    const refreshTokenMaxAge =
      Number(process.env.REFRESH_TOKEN_COOKIE_EXPIRY || 10) *
      24 *
      60 *
      60 *
      1000;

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
            user: loggedInUser,
            accessToken,
            refreshToken,
          },
          "User logged in successfully",
        ),
      );
  }

  // Logout user
  async logoutUser(userId: string, res: Response): Promise<Response> {
    await User.findByIdAndUpdate(
      userId,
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
      .json(new ApiResponse(200, {}, "User logged out successfully"));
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
      ) as RefreshTokenPayload;

      const user = await User.findById(decodedToken._id);

      if (!user) {
        throw new ApiError(401, "Invalid refresh token");
      }

      if (!user.refreshToken) {
        throw new ApiError(
          401,
          "Refresh token has been invalidated. Please login again",
        );
      }

      if (incomingRefreshToken !== user.refreshToken) {
        throw new ApiError(401, "Refresh token is expired or used");
      }

      const { accessToken, refreshToken: newRefreshToken } =
        await this.generateAccessAndRefreshToken(user);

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
    userId: string,
    body: ChangePasswordDTO,
    res: Response,
  ): Promise<Response> {
    const { oldPassword, newPassword } = body;

    if (!oldPassword || !newPassword) {
      throw new ApiError(400, "Old password and new password are required");
    }

    const user = await User.findById(userId);

    if (!user) {
      throw new ApiError(404, "User not found");
    }

    const isPasswordCorrect = await user.isPasswordCorrect(oldPassword);

    if (!isPasswordCorrect) {
      throw new ApiError(400, "Invalid old password");
    }

    user.password = newPassword;
    await user.save({ validateBeforeSave: false });

    return res
      .status(200)
      .json(new ApiResponse(200, {}, "Password changed successfully"));
  }

  // Get current user
  async getCurrentUser(user: IUser, res: Response): Promise<Response> {
    return res
      .status(200)
      .json(new ApiResponse(200, { user }, "User fetched successfully"));
  }

  // Forgot password - send OTP
  async sendPasswordResetOTP(
    body: ForgotPasswordDTO,
    res: Response,
  ): Promise<Response> {
    const { email } = body;

    if (!email) {
      throw new ApiError(400, "Email is required");
    }

    // Find user
    const user = await User.findOne({ email });

    if (!user) {
      throw new ApiError(404, "User with this email does not exist");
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
      await emailService.sendOTPEmail(email, otpData.otp, user.fullname);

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
    body: ForgotPasswordDTO,
    res: Response,
  ): Promise<Response> {
    const { email } = body;

    if (!email) {
      throw new ApiError(400, "Email is required");
    }

    // Find user
    const user = await User.findOne({ email });

    if (!user) {
      throw new ApiError(404, "User with this email does not exist");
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
      await emailService.sendOTPEmail(email, otpData.otp, user.fullname);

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
    body: VerifyOTPDTO,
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

    // Find user using the email from the valid reset
    const user = await User.findOne({ email: validReset.email });

    if (!user) {
      throw new ApiError(404, "User not found");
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
    const resetTokenPayload: ResetTokenPayload = {
      userId: user._id.toString(),
      email: user.email,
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
    body: ResetPasswordDTO,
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
    let decoded: ResetTokenPayload;
    try {
      decoded = jwt.verify(
        resetToken,
        process.env.RESET_TOKEN_SECRET || process.env.ACCESS_TOKEN_SECRET,
      ) as ResetTokenPayload;
    } catch (error) {
      throw new ApiError(401, "Invalid or expired reset token");
    }

    if (decoded.purpose !== "password-reset") {
      throw new ApiError(401, "Invalid reset token");
    }

    // Find user
    const user = await User.findById(decoded.userId);

    if (!user) {
      throw new ApiError(404, "User not found");
    }

    // Update password
    user.password = newPassword;
    user.refreshToken = undefined;
    await user.save();

    // Send confirmation email
    try {
      await emailService.sendPasswordResetConfirmation(
        user.email,
        user.fullname,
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

  // User signup with OTP verification
  async userSignup(body: any, files: any, res: Response): Promise<Response> {
    const { firstName, lastName, email, mobile, password, language } = body;

    if (
      !firstName ||
      !lastName ||
      !email ||
      !mobile ||
      !password ||
      !language
    ) {
      throw new ApiError(400, "All fields are required");
    }

    // Check if user already exists
    const existedUser = await User.findOne({
      $or: [{ email }, { mobile }],
    });

    if (existedUser) {
      const field = existedUser.email === email ? "email" : "mobile number";
      throw new ApiError(409, `User already exists with this ${field}`);
    }

    const fullname = `${firstName} ${lastName}`;

    // Handle avatar upload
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

    // Create user with isEmailVerified = false
    const newUser = await User.create({
      fullname,
      email,
      mobile,
      password,
      avatar: avatarUrl,
      role: "user",
      language,
      isEmailVerified: false,
      emailVerificationExpiresAt: new Date(Date.now() + 60 * 60 * 1000), // 1 hour from now
      isPremiumMember: true,
      premiumExpiresAt: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000), // 5 days from now
    });

    // Generate OTP
    const otpData = otpService.generateOTPData(email);

    // Store OTP in database
    await SignupOTP.create({
      email,
      hashedOTP: otpData.hashedOTP,
      expiresAt: otpData.otpExpiresAt,
    });

    // Send OTP via email
    try {
      await emailService.sendSignupOTP(email, fullname, otpData.otp);
    } catch (error) {
      // Delete user if email fails
      await User.findByIdAndDelete(newUser._id);
      // Delete OTP record
      await SignupOTP.deleteOne({ email });
      throw new ApiError(
        500,
        "Failed to send OTP. Please try again with a valid email.",
      );
    }

    // Store OTP temporarily (you should implement this with a separate collection)
    // For now, returning a success message
    return res
      .status(201)
      .json(
        new ApiResponse(
          201,
          { email },
          "User account created. Please verify your email with the OTP sent to your email address.",
        ),
      );
  }

  // Verify user signup OTP
  async verifyUserSignupOTP(body: any, res: Response): Promise<Response> {
    const { email, otp } = body;

    if (!email || !otp) {
      throw new ApiError(400, "Email and OTP are required");
    }

    // Find user by email
    const user = await User.findOne({ email });

    if (!user) {
      throw new ApiError(404, "User not found");
    }

    if (user.isEmailVerified) {
      throw new ApiError(400, "Email is already verified");
    }

    // Find stored OTP
    const signupOTPRecord = await SignupOTP.findOne({ email });

    if (!signupOTPRecord) {
      throw new ApiError(
        400,
        "OTP not found or has expired. Please request a new OTP.",
      );
    }

    // Check if OTP has expired
    if (new Date() > signupOTPRecord.expiresAt) {
      await SignupOTP.deleteOne({ email });
      throw new ApiError(400, "OTP has expired. Please request a new OTP.");
    }

    // Verify OTP
    const isOTPValid = otpService.verifyOTP(
      otp,
      email,
      signupOTPRecord.hashedOTP,
    );

    if (!isOTPValid) {
      throw new ApiError(401, "Invalid OTP");
    }

    // Delete OTP after successful verification
    await SignupOTP.deleteOne({ email });

    // Mark user as verified
    user.isEmailVerified = true;
    user.emailVerificationExpiresAt = null; // Clear TTL field so user doesn't get auto-deleted
    await user.save();

    // Generate tokens
    const { accessToken, refreshToken } =
      await this.generateAccessAndRefreshToken(user);

    const verifiedUser = await User.findById(user._id).select(
      "-password -refreshToken",
    );

    // Set cookies
    const accessTokenMaxAge =
      Number(process.env.ACCESS_TOKEN_COOKIE_EXPIRY || 1) * 24 * 60 * 60 * 1000;
    const refreshTokenMaxAge =
      Number(process.env.REFRESH_TOKEN_COOKIE_EXPIRY || 10) *
      24 *
      60 *
      60 *
      1000;

    const accessTokenOptions = {
      maxAge: accessTokenMaxAge,
      ...this.getCookieOptions(),
    };

    const refreshTokenOptions = {
      maxAge: refreshTokenMaxAge,
      ...this.getCookieOptions(),
    };

    // Send welcome email
    try {
      await emailService.sendWelcomeEmail(user.email, user.fullname);
    } catch (error) {
      console.error("Failed to send welcome email:", error);
    }

    return res
      .status(200)
      .cookie("accessToken", accessToken, accessTokenOptions)
      .cookie("refreshToken", refreshToken, refreshTokenOptions)
      .json(
        new ApiResponse(
          200,
          { user: verifiedUser, accessToken, refreshToken },
          "Email verified successfully",
        ),
      );
  }

  // Resend signup OTP
  async resendUserSignupOTP(body: any, res: Response): Promise<Response> {
    const { email } = body;

    if (!email) {
      throw new ApiError(400, "Email is required");
    }

    // Find user
    const user = await User.findOne({ email });

    if (!user) {
      throw new ApiError(404, "User not found");
    }

    if (user.isEmailVerified) {
      throw new ApiError(400, "Email is already verified");
    }

    // Generate new OTP
    const otpData = otpService.generateOTPData(email);

    // Delete old OTP and create new one
    await SignupOTP.deleteOne({ email });
    await SignupOTP.create({
      email,
      hashedOTP: otpData.hashedOTP,
      expiresAt: otpData.otpExpiresAt,
    });

    // Send OTP via email
    try {
      await emailService.sendSignupOTP(email, user.fullname, otpData.otp);
    } catch (error) {
      throw new ApiError(500, "Failed to send OTP. Please try again.");
    }

    return res
      .status(200)
      .json(new ApiResponse(200, { email }, "OTP sent to your email"));
  }
}

export default new AuthService();
