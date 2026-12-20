export type NotificationType =
  | "care_circle_invite"
  | "care_circle_accepted"
  | "care_circle_declined"
  | "care_circle_revoked"
  | "goal_milestone"
  | "wellness_reminder"
  | "system";

export interface Notification {
  id: string;
  notification_type: NotificationType;
  title: string;
  message: string;
  related_object_type: string;
  related_object_id: string | null;
  is_read: boolean;
  read_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface NotificationFilters {
  is_read?: boolean;
  notification_type?: NotificationType;
  page?: number;
  page_size?: number;
}

export interface UnreadCountResponse {
  unread_count: number;
}

export interface MarkAllReadResponse {
  marked_read_count: number;
}
