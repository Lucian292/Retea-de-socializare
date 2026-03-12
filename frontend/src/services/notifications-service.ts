import { apiRequest } from "@/services/api-client";
import type { Notification } from "@/types/notification";
import type { PaginatedResult } from "@/types/common";

export const notificationsService = {
  getNotifications: (page = 1, pageSize = 20) =>
    apiRequest<PaginatedResult<Notification>>(
      `/api/v1/notifications?page=${page}&pageSize=${pageSize}`,
    ),

  getUnreadCount: () => apiRequest<number>("/api/v1/notifications/unread-count"),

  markAsRead: (notificationId: string) =>
    apiRequest<void>(`/api/v1/notifications/${notificationId}/read`, {
      method: "POST",
    }),

  markAllAsRead: () =>
    apiRequest<void>("/api/v1/notifications/read-all", {
      method: "POST",
    }),
};
