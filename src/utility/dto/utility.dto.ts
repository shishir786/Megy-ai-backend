// File Upload
export interface UploadedFile {
  url: string;
  path: string;
  filename: string;
}

// OTP Service
export interface OTPData {
  otp: string;
  hashedOTP: string;
  otpCreatedAt: Date;
  otpExpiresAt: Date;
}

export interface RateLimitResult {
  allowed: boolean;
  message?: string;
}

// Email Service
export interface EmailTestResult {
  success: boolean;
  messageId?: string;
  error?: string;
}

export interface EmailConnectionTest {
  success: boolean;
  error?: string;
}
