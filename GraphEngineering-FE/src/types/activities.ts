export type ActivityCategory =
  | "movement"
  | "mindfulness"
  | "social"
  | "rest"
  | "creative"
  | "outdoors"
  | "nutrition"
  | "self_care"
  | "other";

export type IntensityLevel = "low" | "moderate" | "high";

export interface Activity {
  id: string;
  name: string;
  category: ActivityCategory;
  description: string;
  is_system_default: boolean;
  default_duration_minutes: number | null;
  created_at: string;
  updated_at: string;
}

export interface ActivityInput {
  name: string;
  category: ActivityCategory;
  description?: string;
  default_duration_minutes?: number | null;
}

export interface ActivityLog {
  id: string;
  activity: string;
  activity_name: string;
  activity_category: ActivityCategory;
  observation: string | null;
  performed_date: string;
  duration_minutes: number;
  intensity: IntensityLevel;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface ActivityLogInput {
  activity: string;
  observation?: string | null;
  performed_date: string;
  duration_minutes: number;
  intensity: IntensityLevel;
  notes?: string;
}

export interface ActivityFilters {
  category?: ActivityCategory;
  is_system_default?: boolean;
  search?: string;
  page?: number;
  page_size?: number;
}

export interface ActivityLogFilters {
  performed_date?: string;
  start_date?: string;
  end_date?: string;
  activity?: string;
  observation?: string;
  page?: number;
  page_size?: number;
}
