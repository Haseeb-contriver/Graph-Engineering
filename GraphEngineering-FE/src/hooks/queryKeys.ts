import type {
  ActivityFilters,
  ActivityLogFilters,
  CareCircleFilters,
  GoalFilters,
  NotificationFilters,
  ObservationFilters,
} from "@/types";

export const queryKeys = {
  profile: ["profile"] as const,
  routine: ["profile", "routine"] as const,
  stressors: ["profile", "stressors"] as const,
  onboarding: ["onboarding"] as const,
  observations: (filters?: ObservationFilters) =>
    ["observations", filters ?? {}] as const,
  observationsRange: (startDate?: string, endDate?: string) =>
    ["observations", "range", { startDate, endDate }] as const,
  activities: (filters?: ActivityFilters) =>
    ["activities", "catalog", filters ?? {}] as const,
  activityLogs: (filters?: ActivityLogFilters) =>
    ["activities", "logs", filters ?? {}] as const,
  activityLogsRange: (startDate?: string, endDate?: string) =>
    ["activities", "logs", "range", { startDate, endDate }] as const,
  goals: (filters?: GoalFilters) => ["goals", filters ?? {}] as const,
  goalProgress: (goalId: string) => ["goals", goalId, "progress"] as const,
  careCircle: (filters?: CareCircleFilters) =>
    ["care-circle", filters ?? {}] as const,
  sharedSummary: (
    membershipId: string,
    params?: { start_date?: string; end_date?: string }
  ) => ["care-circle", membershipId, "shared-summary", params ?? {}] as const,
  notifications: (filters?: NotificationFilters) =>
    ["notifications", filters ?? {}] as const,
  unreadCount: ["notifications", "unread-count"] as const,
};
