import type {
  MarkAllReadResponse,
  Notification,
  NotificationFilters,
  PaginatedResponse,
  UnreadCountResponse,
} from "@/types";
import { apiRequest } from "./client";

export const notificationsApi = {
  list(
    filters?: NotificationFilters
  ): Promise<PaginatedResponse<Notification>> {
    return apiRequest<PaginatedResponse<Notification>>("/notifications/", {
      params: filters ? { ...filters } : undefined,
    });
  },

  updateReadState(id: string, is_read: boolean): Promise<Notification> {
    return apiRequest<Notification>(`/notifications/${id}/`, {
      method: "PATCH",
      body: { is_read },
    });
  },

  markRead(id: string): Promise<Notification> {
    return apiRequest<Notification>(`/notifications/${id}/mark-read/`, {
      method: "POST",
    });
  },

  markAllRead(): Promise<MarkAllReadResponse> {
    return apiRequest<MarkAllReadResponse>("/notifications/mark-all-read/", {
      method: "POST",
    });
  },

  getUnreadCount(): Promise<UnreadCountResponse> {
    return apiRequest<UnreadCountResponse>("/notifications/unread-count/");
  },
};
