// Auth DTOs
export interface RegisterUserDTO {
  firstName: string;
  lastName: string;
  email: string;
  mobile: string;
  password: string;
  language: string;
}

export interface UserSignupDTO {
  firstName: string;
  lastName: string;
  email: string;
  mobile: string;
  password: string;
  language: string;
}

export interface VerifySignupOTPDTO {
  email: string;
  otp: string;
}

export interface ResendSignupOTPDTO {
  email: string;
}

export interface LoginUserDTO {
  email: string;
  password: string;
}

export interface ChangePasswordDTO {
  oldPassword: string;
  newPassword: string;
}

export interface ForgotPasswordDTO {
  email: string;
}

export interface VerifyOTPDTO {
  otp: string;
}

export interface ResetPasswordDTO {
  newPassword: string;
  confirmPassword: string;
}

export interface TestEmailDTO {
  email: string;
}

// JWT Payloads
export interface JWTPayload {
  _id: string;
  email: string;
  fullname: string;
  role: "user" | "admin";
}

export interface RefreshTokenPayload {
  _id: string;
  role: "user" | "admin";
}

export interface ResetTokenPayload {
  userId: string;
  email: string;
  purpose: "password-reset";
}
