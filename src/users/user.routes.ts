import { Router } from "express";
import { verifyJWT } from "../middlewares/auth.middleware.js";
import { verifyAdminJWT } from "../middlewares/admin-auth.middleware.js";
import {
  currentUser,
  deleteUser,
  updateUser,
  updateAvatar,
  getAllUsers,
  getBlockedUsers,
  getUserById,
  searchUsers,
  deleteUserById,
  getTotalUsers,
  exportUsers,
  blockUser,
  unblockUser,
  getUserGrowth,
} from "./user.controller.js";
import { upload } from "../middlewares/multer.middleware.js";

const router: Router = Router();

// User routes - secured with user authentication
router.route("/current-user").get(verifyJWT, currentUser);
router.route("/update-user").patch(verifyJWT, updateUser);
router
  .route("/update-avatar")
  .patch(verifyJWT, upload.single("avatar"), updateAvatar);
  //need to check
router.route("/delete-user").delete(verifyJWT, deleteUser);
// Admin routes - secured with admin authentication
router.route("/all").get(verifyAdminJWT, getAllUsers);
router.route("/blocked").get(verifyAdminJWT, getBlockedUsers);
router.route("/search").get(verifyAdminJWT, searchUsers);
router.route("/total").get(verifyAdminJWT, getTotalUsers);
router.route("/export").get(verifyAdminJWT, exportUsers);
router.route("/growth").get(verifyAdminJWT, getUserGrowth);
router.route("/:id").get(verifyAdminJWT, getUserById);
router.route("/:id/block").patch(verifyAdminJWT, blockUser);
router.route("/:id/unblock").patch(verifyAdminJWT, unblockUser);
router.route("/:id").delete(verifyAdminJWT, deleteUserById);

export default router;
