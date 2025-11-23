import crypto from "crypto";
import { OTPData, RateLimitResult } from "./dto/utility.dto.js";

class OTPService {
  /**
   * Generate a 6-digit OTP
   */
  generateOTP(): string {
    return crypto.randomInt(100000, 999999).toString();
  }

  /**
   * Generate OTP hash for secure storage
   */
  hashOTP(otp: string, email: string): string {
    const secret = process.env.OTP_SECRET || "default-otp-secret";
    return crypto
      .createHmac("sha256", secret)
      .update(otp + email)
      .digest("hex");
  }

  /**
   * Verify OTP against stored hash
   */
  verifyOTP(otp: string, email: string, hashedOTP: string): boolean {
    const computedHash = this.hashOTP(otp, email);
    return crypto.timingSafeEqual(
      Buffer.from(computedHash, "hex"),
      Buffer.from(hashedOTP, "hex"),
    );
  }

  /**
   * Check if OTP has expired
   */
  isOTPExpired(otpCreatedAt: Date, expiryMinutes: number = 10): boolean {
    const now = new Date();
    const expiryTime = new Date(
      otpCreatedAt.getTime() + expiryMinutes * 60 * 1000,
    );
    return now > expiryTime;
  }

  /**
   * Generate OTP data for storage
   */
  generateOTPData(email: string): OTPData {
    const otp = this.generateOTP();
    const hashedOTP = this.hashOTP(otp, email);
    const otpCreatedAt = new Date();
    const otpExpiresAt = new Date(otpCreatedAt.getTime() + 10 * 60 * 1000); // 10 minutes

    return {
      otp, // Plain OTP for sending email (don't store this)
      hashedOTP, // Store this in database
      otpCreatedAt,
      otpExpiresAt,
    };
  }

  /**
   * Validate OTP attempt with rate limiting data
   */
  validateAttemptRate(
    attempts: number = 0,
    lastAttempt: Date | null = null,
    maxAttempts: number = 5,
    lockoutMinutes: number = 15,
  ): RateLimitResult {
    const now = new Date();

    // Check if account is locked
    if (attempts >= maxAttempts && lastAttempt) {
      const lockoutTime = new Date(
        lastAttempt.getTime() + lockoutMinutes * 60 * 1000,
      );
      if (now < lockoutTime) {
        const remainingMinutes = Math.ceil(
          (lockoutTime.getTime() - now.getTime()) / (60 * 1000),
        );
        return {
          allowed: false,
          message: `Too many failed attempts. Try again in ${remainingMinutes} minutes.`,
        };
      } else {
        // Lockout period has expired, reset attempts
        return {
          allowed: true,
          message: "Lockout period expired. You can try again.",
        };
      }
    }

    // Check if approaching rate limit
    if (attempts >= maxAttempts - 1) {
      return {
        allowed: true,
        message: `Warning: ${maxAttempts - attempts} attempts remaining before lockout.`,
      };
    }

    return {
      allowed: true,
    };
  }

  /**
   * Clean expired OTP data
   */
  shouldCleanOTPData(
    otpCreatedAt: Date | null,
    expiryMinutes: number = 10,
  ): boolean {
    if (!otpCreatedAt) return false;
    return this.isOTPExpired(otpCreatedAt, expiryMinutes);
  }
}

export default new OTPService();
