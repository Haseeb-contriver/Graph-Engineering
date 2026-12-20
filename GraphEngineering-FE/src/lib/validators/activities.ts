import { z } from "zod";
import { getTomorrowIsoDate } from "@/lib/utils";
import type { ActivityCategory, IntensityLevel } from "@/types";

export const ACTIVITY_CATEGORIES: readonly ActivityCategory[] = [
  "movement",
  "mindfulness",
  "social",
  "rest",
  "creative",
  "outdoors",
  "nutrition",
  "self_care",
  "other",
] as const;

export const INTENSITY_LEVELS: readonly IntensityLevel[] = [
  "low",
  "moderate",
  "high",
] as const;

export const customActivitySchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Activity name is required.")
    .max(120, "Activity name must be 120 characters or fewer."),
  category: z.enum([
    "movement",
    "mindfulness",
    "social",
    "rest",
    "creative",
    "outdoors",
    "nutrition",
    "self_care",
    "other",
  ]),
  description: z.string().optional().default(""),
  default_duration_minutes: z
    .union([z.string(), z.number(), z.null()])
    .optional()
    .transform((val) => {
      if (val === undefined || val === null || val === "") return null;
      const num = Number(val);
      return Number.isNaN(num) ? NaN : num;
    })
    .refine(
      (val) => val === null || (Number.isInteger(val) && val >= 1 && val <= 1440),
      "Default duration must be between 1 and 1440 minutes."
    ),
});

export type CustomActivityFormValues = z.infer<typeof customActivitySchema>;

export const activityLogSchema = z.object({
  activity: z.string().min(1, "Please select an activity."),
  observation: z.string().nullable().optional().default(null),
  performed_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD format.")
    .refine(
      (date) => date <= getTomorrowIsoDate(),
      "Performed date cannot be in the future."
    ),
  duration_minutes: z.coerce
    .number()
    .int("Duration must be a whole number of minutes.")
    .min(1, "Duration must be at least 1 minute.")
    .max(1440, "Duration cannot exceed 1440 minutes."),
  intensity: z.enum(["low", "moderate", "high"]),
  notes: z.string().optional().default(""),
});

export type ActivityLogFormValues = z.infer<typeof activityLogSchema>;
export type ActivityLogFormInput = z.input<typeof activityLogSchema>;
