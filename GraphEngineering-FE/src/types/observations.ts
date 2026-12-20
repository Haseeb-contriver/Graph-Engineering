export interface MoodRecord {
  id: string;
  rating: number;
  label: string;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface MoodRecordInput {
  rating: number;
  label?: string;
  notes?: string;
}

export interface StressRecord {
  id: string;
  rating: number;
  triggers: string;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface StressRecordInput {
  rating: number;
  triggers?: string;
  notes?: string;
}

export interface EnergyRecord {
  id: string;
  rating: number;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface EnergyRecordInput {
  rating: number;
  notes?: string;
}

export interface SleepRecord {
  id: string;
  duration_hours: string | number;
  quality_rating: number | null;
  bedtime: string | null;
  wake_time: string | null;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface SleepRecordInput {
  duration_hours: number | string;
  quality_rating?: number | null;
  bedtime?: string | null;
  wake_time?: string | null;
  notes?: string;
}

export interface Observation {
  id: string;
  observed_date: string;
  journal_text: string;
  fatigue_level: number | null;
  notes: string;
  mood_record: MoodRecord | null;
  stress_record: StressRecord | null;
  energy_record: EnergyRecord | null;
  sleep_record: SleepRecord | null;
  created_at: string;
  updated_at: string;
}

export interface ObservationInput {
  observed_date: string;
  journal_text?: string;
  fatigue_level?: number | null;
  notes?: string;
  mood_record?: MoodRecordInput | null;
  stress_record?: StressRecordInput | null;
  energy_record?: EnergyRecordInput | null;
  sleep_record?: SleepRecordInput | null;
}

export interface ObservationFilters {
  observed_date?: string;
  start_date?: string;
  end_date?: string;
  has_journal?: boolean;
  page?: number;
  page_size?: number;
}
