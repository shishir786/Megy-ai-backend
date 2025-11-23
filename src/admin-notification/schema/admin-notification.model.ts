import mongoose, { Schema } from "mongoose";

interface IAdminNotification extends mongoose.Document {
  adminId: mongoose.Types.ObjectId;
  title: string;
  message: string;
  type:
    | "user_registered"
    | "user_blocked"
    | "user_deleted"
    | "admin_created"
    | "admin_deleted"
    | "general";
  isRead: boolean;
  userId?: mongoose.Types.ObjectId;
  targetAdminId?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const adminNotificationSchema = new Schema<IAdminNotification>(
  {
    adminId: {
      type: Schema.Types.ObjectId,
      ref: "Admin",
      required: true,
      index: true,
    },
    title: { type: String, required: true },
    message: { type: String, required: true },
    type: {
      type: String,
      enum: [
        "user_registered",
        "user_blocked",
        "user_deleted",
        "admin_created",
        "admin_deleted",
        "general",
      ],
      default: "general",
    },
    isRead: { type: Boolean, default: false },
    userId: { type: Schema.Types.ObjectId, ref: "User" },
    targetAdminId: { type: Schema.Types.ObjectId, ref: "Admin" },
  },
  { timestamps: true },
);

// Index for faster queries
adminNotificationSchema.index({ adminId: 1, isRead: 1 });
adminNotificationSchema.index({ createdAt: -1 });

// TTL index: Auto-delete notifications after 60 days (5184000 seconds)
adminNotificationSchema.index(
  { createdAt: 1 },
  { expireAfterSeconds: 5184000 },
);

const AdminNotification = mongoose.model<IAdminNotification>(
  "AdminNotification",
  adminNotificationSchema,
);

export default AdminNotification;
export type { IAdminNotification };
