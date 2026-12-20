import { formatShortDate, toNumeric } from "@/lib/utils";
import type { ActivityCategory, ActivityLog, Observation } from "@/types";

export interface WellnessTrendPoint {
  date: string;
  label: string;
  mood: number | null;
  stress: number | null;
  energy: number | null;
  fatigue: number | null;
}

export interface SleepTrendPoint {
  date: string;
  label: string;
  durationHours: number;
  qualityRating: number | null;
}

export interface ActivityCategorySummary {
  category: ActivityCategory;
  label: string;
  totalMinutes: number;
  sessionCount: number;
}

export interface InsightsSummaryStats {
  totalObservations: number;
  averageMood: number | null;
  averageStress: number | null;
  averageEnergy: number | null;
  averageFatigue: number | null;
  averageSleepHours: number | null;
  totalActivityMinutes: number;
  totalActivitySessions: number;
}

function average(nums: number[]): number | null {
  if (nums.length === 0) return null;
  const total = nums.reduce((sum, n) => sum + n, 0);
  return Number((total / nums.length).toFixed(1));
}

export function buildInsightsSummary(
  observations: Observation[],
  activityLogs: ActivityLog[]
): InsightsSummaryStats {
  const moods: number[] = [];
  const stresses: number[] = [];
  const energies: number[] = [];
  const fatigues: number[] = [];
  const sleeps: number[] = [];

  for (const obs of observations) {
    if (obs.mood_record) moods.push(obs.mood_record.rating);
    if (obs.stress_record) stresses.push(obs.stress_record.rating);
    if (obs.energy_record) energies.push(obs.energy_record.rating);
    if (obs.fatigue_level !== null && obs.fatigue_level !== undefined) {
      fatigues.push(obs.fatigue_level);
    }
    if (obs.sleep_record) {
      const hours = toNumeric(obs.sleep_record.duration_hours);
      if (hours !== null) sleeps.push(hours);
    }
  }

  const totalActivityMinutes = activityLogs.reduce(
    (sum, log) => sum + log.duration_minutes,
    0
  );

  return {
    totalObservations: observations.length,
    averageMood: average(moods),
    averageStress: average(stresses),
    averageEnergy: average(energies),
    averageFatigue: average(fatigues),
    averageSleepHours: average(sleeps),
    totalActivityMinutes,
    totalActivitySessions: activityLogs.length,
  };
}

export function buildWellnessTrendSeries(
  observations: Observation[]
): WellnessTrendPoint[] {
  const sorted = [...observations].sort((a, b) =>
    a.observed_date.localeCompare(b.observed_date)
  );

  return sorted
    .filter(
      (obs) =>
        obs.mood_record !== null ||
        obs.stress_record !== null ||
        obs.energy_record !== null ||
        obs.fatigue_level !== null
    )
    .map((obs) => ({
      date: obs.observed_date,
      label: formatShortDate(obs.observed_date),
      mood: obs.mood_record?.rating ?? null,
      stress: obs.stress_record?.rating ?? null,
      energy: obs.energy_record?.rating ?? null,
      fatigue: obs.fatigue_level ?? null,
    }));
}

export function buildSleepTrendSeries(
  observations: Observation[]
): SleepTrendPoint[] {
  const sorted = [...observations].sort((a, b) =>
    a.observed_date.localeCompare(b.observed_date)
  );

  const points: SleepTrendPoint[] = [];
  for (const obs of sorted) {
    if (!obs.sleep_record) continue;
    const duration = toNumeric(obs.sleep_record.duration_hours);
    if (duration === null) continue;
    points.push({
      date: obs.observed_date,
      label: formatShortDate(obs.observed_date),
      durationHours: duration,
      qualityRating: obs.sleep_record.quality_rating ?? null,
    });
  }
  return points;
}

export function buildActivityCategoryBreakdown(
  activityLogs: ActivityLog[]
): ActivityCategorySummary[] {
  const map = new Map<ActivityCategory, { totalMinutes: number; sessionCount: number }>();

  for (const log of activityLogs) {
    const existing = map.get(log.activity_category) ?? {
      totalMinutes: 0,
      sessionCount: 0,
    };
    existing.totalMinutes += log.duration_minutes;
    existing.sessionCount += 1;
    map.set(log.activity_category, existing);
  }

  return Array.from(map.entries())
    .map(([category, stats]) => ({
      category,
      label: category
        .split("_")
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(" "),
      totalMinutes: stats.totalMinutes,
      sessionCount: stats.sessionCount,
    }))
    .sort((a, b) => b.totalMinutes - a.totalMinutes);
}
