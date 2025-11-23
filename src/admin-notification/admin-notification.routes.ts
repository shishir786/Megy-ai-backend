import { Router } from "express";
import { verifyAdminJWT } from "../middlewares/admin-auth.middleware.js";
import {
  getNotifications,
  markAllAsRead,
  getUnreadCount,
} from "./admin-notification.controller.js";

const router: Router = Router();

// All routes require admin authentication
router.use(verifyAdminJWT);

router.route("/").get(getNotifications);
router.route("/unread-count").get(getUnreadCount);
router.route("/mark-all-as-read").patch(markAllAsRead);

export default router;
