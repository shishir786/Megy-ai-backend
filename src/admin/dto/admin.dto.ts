// Admin Auth DTOs
export interface RegisterAdminDTO {
  fullname: string;
  email: string;
  mobile?: string;
  password: string;
  role?: "admin" | "superadmin";
}

export interface LoginAdminDTO {
  email: string;
  password: string;
}

export interface ChangeAdminPasswordDTO {
  oldPassword: string;
  newPassword: string;
}

export interface ForgotAdminPasswordDTO {
  email: string;
}

export interface VerifyAdminOTPDTO {
  otp: string;
}

export interface ResetAdminPasswordDTO {
  newPassword: string;
  confirmPassword: string;
}

export interface UpdateAdminDTO {
  fullname?: string;
  email?: string;
  mobile?: string;
}

export interface EditAdminDTO {
  fullname?: string;
  email?: string;
  mobile?: string;
  role?: "admin" | "superadmin";
  isBlocked?: boolean;
}

// JWT Payloads for Admin
export interface AdminJWTPayload {
  _id: string;
  email: string;
  fullname: string;
  role: "admin" | "superadmin";
}

export interface AdminRefreshTokenPayload {
  _id: string;
  role: "admin" | "superadmin";
}

export interface AdminResetTokenPayload {
  userId: string;
  email: string;
  purpose: string;
}
