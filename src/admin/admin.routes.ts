import { Router } from "express";
import { verifyAdminJWT } from "../middlewares/admin-auth.middleware.js";
import { verifySuperAdmin } from "../middlewares/superadmin.middleware.js";
import { upload } from "../middlewares/multer.middleware.js";
import {
  allAdmins,
  changePassword,
  deleteAdmin,
  editAdmin,
  forgotPassword,
  getCurrentAdmin,
  loginAdmin,
  logoutAdmin,
  refreshAccessToken,
  registerAdmin,
  resendOTP,
  resetPassword,
  updateAdmin,
  updateAvatar,
  verifyResetOTP,
} from "./admin.controller.js";
import { SubscriptionController } from "../subscription/subscription.controller.js";

const router: Router = Router();

// Public routes (no authentication required)
router.route("/login").post(loginAdmin);
router.route("/refresh-token").post(refreshAccessToken);

// Password reset routes (public)
router.route("/forgot-password").post(forgotPassword);
router.route("/resend-otp").post(resendOTP);
router.route("/verify-reset-otp").post(verifyResetOTP);
router.route("/reset-password").post(resetPassword);

// Protected routes (authentication required)
router.use(verifyAdminJWT);

router.route("/logout").post(logoutAdmin);
router.route("/change-password").post(changePassword);
router.route("/me").get(getCurrentAdmin);
router.route("/all-admins").get(allAdmins);

// Profile management routes
router.route("/update-profile").patch(updateAdmin);
router.route("/update-avatar").patch(upload.single("avatar"), updateAvatar);
// Subscription pricing management routes (Admin access)
router.route("/subscription/pricing").get(SubscriptionController.getAllPricing);
router
  .route("/subscription/subscription-price")
  .put(SubscriptionController.updateSubscriptionPrice);
router
  .route("/subscription/energy-card-price")
  .put(SubscriptionController.updateEnergyCardPrice);

// S
// Super admin only routes
router
  .route("/register")
  .post(
    verifySuperAdmin,
    upload.fields([{ name: "avatar", maxCount: 1 }]),
    registerAdmin,
  );
router.route("/edit-admin/:id").patch(verifySuperAdmin, editAdmin);
router.route("/delete-admin/:id").delete(verifySuperAdmin, deleteAdmin);

export default router;
