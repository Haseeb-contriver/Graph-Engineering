export type StressorCategory =
  | "work"
  | "academic"
  | "relationships"
  | "finances"
  | "health"
  | "sleep"
  | "environment"
  | "other";

export interface DailyRoutine {
  id: string;
  wake_time: string | null;
  sleep_time: string | null;
  target_sleep_hours: string | number | null;
  work_schedule: string;
  morning_routine: string;
  evening_routine: string;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface DailyRoutineInput {
  wake_time?: string | null;
  sleep_time?: string | null;
  target_sleep_hours?: number | string | null;
  work_schedule?: string;
  morning_routine?: string;
  evening_routine?: string;
  notes?: string;
}

export interface UserStressor {
  id: string;
  name: string;
  category: StressorCategory;
  severity: number;
  notes: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface UserStressorInput {
  name: string;
  category: StressorCategory;
  severity: number;
  notes?: string;
  is_active?: boolean;
}

export interface WellnessProfile {
  id: string;
  display_name: string;
  timezone: string;
  wellness_focus: string;
  preferred_check_in_time: string | null;
  support_preferences: Record<string, unknown>;
  notifications_enabled: boolean;
  onboarding_completed: boolean;
  onboarding_completed_at: string | null;
  daily_routine: DailyRoutine | null;
  stressors: UserStressor[];
  created_at: string;
  updated_at: string;
}

export interface WellnessProfileUpdateInput {
  display_name?: string;
  timezone?: string;
  wellness_focus?: string;
  preferred_check_in_time?: string | null;
  support_preferences?: Record<string, unknown>;
  notifications_enabled?: boolean;
}

export interface OnboardingState {
  onboarding_completed: boolean;
  onboarding_completed_at: string | null;
  profile: WellnessProfile;
}

export interface OnboardingSubmissionInput {
  display_name?: string;
  timezone?: string;
  wellness_focus?: string;
  preferred_check_in_time?: string | null;
  support_preferences?: Record<string, unknown>;
  notifications_enabled?: boolean;
  daily_routine?: DailyRoutineInput;
  stressors?: UserStressorInput[];
  complete?: boolean;
}
