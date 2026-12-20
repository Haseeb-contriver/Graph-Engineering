import type { ActivityCategory, IntensityLevel } from "./activities";
import type { GoalCategory, GoalStatus } from "./goals";

export type MembershipStatus = "pending" | "active" | "declined" | "revoked";
export type ViewerRole = "owner" | "supporter";

export interface CareCirclePermissionFlags {
  allow_mood: boolean;
  allow_stress: boolean;
  allow_energy: boolean;
  allow_sleep: boolean;
  allow_activities: boolean;
  allow_goals: boolean;
  allow_journals: boolean;
}

export interface CareCirclePermission extends CareCirclePermissionFlags {
  updated_at: string;
}

export interface CareCircleMembership {
  id: string;
  owner_id: string;
  supporter_id: string | null;
  invited_email: string;
  relationship_label: string;
  status: MembershipStatus;
  viewer_role: ViewerRole;
  permissions: CareCirclePermission;
  responded_at: string | null;
  revoked_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface CareCircleInviteInput {
  supporter_email: string;
  relationship_label?: string;
  permissions?: Partial<CareCirclePermissionFlags>;
}

export interface CareCircleFilters {
  role?: ViewerRole;
  status?: MembershipStatus;
  page?: number;
  page_size?: number;
}

export interface SharedObservation {
  id: string;
  observed_date: string;
  mood_record?: { rating: number; label: string } | null;
  stress_record?: { rating: number; triggers: string } | null;
  fatigue_level?: number | null;
  energy_record?: { rating: number } | null;
  sleep_record?: {
    duration_hours: string;
    quality_rating: number | null;
    bedtime: string | null;
    wake_time: string | null;
  } | null;
  journal_text?: string;
}

export interface SharedActivity {
  id: string;
  activity_name: string;
  activity_category: ActivityCategory;
  performed_date: string;
  duration_minutes: number;
  intensity: IntensityLevel;
  notes?: string;
}

export interface SharedGoal {
  id: string;
  title: string;
  category: GoalCategory;
  status: GoalStatus;
  target_value: string | null;
  current_value: string;
  unit: string;
  start_date: string;
  target_date: string | null;
}

export interface SharedSummaryResponse {
  membership_id: string;
  status: MembershipStatus;
  owner_display_name: string;
  relationship_label: string;
  permissions: CareCirclePermission;
  observations: SharedObservation[] | null;
  activities: SharedActivity[] | null;
  goals: SharedGoal[] | null;
}
