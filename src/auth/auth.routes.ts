import { Router } from "express";
import { verifyJWT } from "../middlewares/auth.middleware.js";
import { verifyAdminJWT } from "../middlewares/admin-auth.middleware.js";
import { upload } from "../middlewares/multer.middleware.js";
import {
  changePassword,
  forgotPassword,
  getCurrentUser,
  login,
  logout,
  refreshAccessToken,
  registerUser,
  resendOTP,
  resetPassword,
  testEmail,
  verifyResetOTP,
  userSignup,
  verifySignupOTP,
  resendSignupOTP,
} from "./auth.controller.js";

const router: Router = Router();

// Admin register route (admin only - automatically verified)
router
  .route("/register")
  .post(
    verifyAdminJWT,
    upload.fields([{ name: "avatar", maxCount: 1 }]),
    registerUser,
  );

// User signup route (requires OTP verification)
router
  .route("/signup")
  .post(upload.fields([{ name: "avatar", maxCount: 1 }]), userSignup);

// Verify user signup OTP
router.route("/verify-signup-otp").post(verifySignupOTP);

// Resend signup OTP
router.route("/resend-signup-otp").post(resendSignupOTP);

// Public login routes
router.route("/login").post(login);
router.route("/refresh-token").post(refreshAccessToken);

// Password reset routes (public)
router.route("/forgot-password").post(forgotPassword);
router.route("/resend-otp").post(resendOTP);
router.route("/verify-reset-otp").post(verifyResetOTP);
router.route("/reset-password").post(resetPassword);

// Email test route (for debugging)
router.route("/test-email").post(testEmail);

// Protected routes (authentication required)
router.use(verifyJWT);

router.route("/logout").post(logout);
router.route("/change-password").post(changePassword);
router.route("/me").get(getCurrentUser);

export default router;
