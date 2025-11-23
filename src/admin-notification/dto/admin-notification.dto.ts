export interface CreateNotificationDTO {
  title: string;
  message: string;
  type?:
    | "user_registered"
    | "user_blocked"
    | "user_deleted"
    | "admin_created"
    | "admin_deleted"
    | "general";
  userId?: string;
  targetAdminId?: string;
}

export interface MarkAsReadDTO {
  notificationIds: string[];
}

export interface GetNotificationsQueryDTO {
  page?: number;
  limit?: number;
  isRead?: boolean;
  type?:
    | "user_registered"
    | "user_blocked"
    | "user_deleted"
    | "admin_created"
    | "admin_deleted"
    | "general";
}
