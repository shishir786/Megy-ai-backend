import { Response } from "express";
import AdminNotification from "./schema/admin-notification.model.js";
import { Admin } from "../admin/schema/admin.model.js";
import ApiResponse from "../utility/api-response.js";
import {
  CreateNotificationDTO,
  GetNotificationsQueryDTO,
} from "./dto/admin-notification.dto.js";

class AdminNotificationService {
  // Create notification for all admins
  async notifyAllAdmins(data: CreateNotificationDTO): Promise<void> {
    try {
      // Get all admin IDs
      const admins = await Admin.find({}, { _id: 1 });

      // Create notifications for all admins
      const notifications = admins.map((admin) => ({
        adminId: admin._id,
        title: data.title,
        message: data.message,
        type: data.type || "general",
        userId: data.userId,
        targetAdminId: data.targetAdminId,
      }));

      await AdminNotification.insertMany(notifications);
    } catch (error) {
      console.error("Error notifying admins:", error);
    }
  }

  // Get notifications for logged-in admin
  async getNotifications(
    adminId: string,
    query: GetNotificationsQueryDTO,
    res: Response,
  ): Promise<Response> {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const skip = (page - 1) * limit;

    // Build filter
    const filter: any = { adminId };
    if (typeof query.isRead === "boolean") {
      filter.isRead = query.isRead;
    }
    if (query.type) {
      filter.type = query.type;
    }

    const [notifications, total, unreadCount] = await Promise.all([
      AdminNotification.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .select("-__v -adminId -userId")
        .lean(),
      AdminNotification.countDocuments(filter),
      AdminNotification.countDocuments({ adminId, isRead: false }),
    ]);

    return res.status(200).json(
      new ApiResponse(
        200,
        {
          notifications,
          pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
          },
          unreadCount,
        },
        "Notifications fetched successfully",
      ),
    );
  }

  // Mark all notifications as read
  async markAllAsRead(adminId: string, res: Response): Promise<Response> {
    await AdminNotification.updateMany(
      { adminId, isRead: false },
      { $set: { isRead: true } },
    );

    return res
      .status(200)
      .json(new ApiResponse(200, {}, "All notifications marked as read"));
  }

  // Get unread count
  async getUnreadCount(adminId: string, res: Response): Promise<Response> {
    const count = await AdminNotification.countDocuments({
      adminId,
      isRead: false,
    });

    return res
      .status(200)
      .json(
        new ApiResponse(200, { unreadCount: count }, "Unread count fetched"),
      );
  }
}

export default new AdminNotificationService();
