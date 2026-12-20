export type GoalCategory =
  | "sleep"
  | "mood"
  | "stress"
  | "mindfulness"
  | "movement"
  | "social"
  | "routine"
  | "wellness"
  | "other";

export type GoalStatus = "active" | "paused" | "completed" | "archived";

export interface Goal {
  id: string;
  title: string;
  description: string;
  category: GoalCategory;
  status: GoalStatus;
  target_value: string | number | null;
  current_value: string | number;
  unit: string;
  start_date: string;
  target_date: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface GoalInput {
  title: string;
  description?: string;
  category: GoalCategory;
  status?: GoalStatus;
  target_value?: number | string | null;
  current_value?: number | string;
  unit?: string;
  start_date?: string;
  target_date?: string | null;
}

export interface GoalProgressLog {
  id: string;
  goal: string;
  logged_date: string;
  value: string | number;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface GoalProgressLogInput {
  logged_date?: string;
  value: number | string;
  notes?: string;
}

export interface GoalFilters {
  status?: GoalStatus;
  category?: GoalCategory;
  search?: string;
  page?: number;
  page_size?: number;
}
