import { z } from "zod";
import type { StressorCategory } from "@/types";

export const STRESSOR_CATEGORIES: readonly StressorCategory[] = [
  "work",
  "academic",
  "relationships",
  "finances",
  "health",
  "sleep",
  "environment",
  "other",
] as const;

const timeStringSchema = z
  .string()
  .trim()
  .refine(
    (val) => val === "" || /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(val),
    "Use HH:MM time format."
  );

export const stressorSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Stressor name is required.")
    .max(120, "Stressor name must be 120 characters or fewer."),
  category: z.enum([
    "work",
    "academic",
    "relationships",
    "finances",
    "health",
    "sleep",
    "environment",
    "other",
  ]),
  severity: z.coerce
    .number()
    .int()
    .min(1, "Severity must be between 1 and 5.")
    .max(5, "Severity must be between 1 and 5."),
  notes: z.string().optional().default(""),
  is_active: z.boolean().default(true),
});

export type StressorFormValues = z.infer<typeof stressorSchema>;

export const dailyRoutineSchema = z.object({
  wake_time: timeStringSchema.optional().default(""),
  sleep_time: timeStringSchema.optional().default(""),
  target_sleep_hours: z
    .union([z.string(), z.number(), z.null()])
    .optional()
    .transform((val) => {
      if (val === undefined || val === null || val === "") return null;
      const num = Number(val);
      return Number.isNaN(num) ? NaN : num;
    })
    .refine(
      (val) => val === null || (!Number.isNaN(val) && val >= 1 && val <= 24),
      "Target sleep hours must be between 1 and 24."
    ),
  work_schedule: z
    .string()
    .max(100, "Work schedule must be 100 characters or fewer.")
    .optional()
    .default(""),
  morning_routine: z.string().optional().default(""),
  evening_routine: z.string().optional().default(""),
  notes: z.string().optional().default(""),
});

export type DailyRoutineFormValues = z.infer<typeof dailyRoutineSchema>;

export const profileUpdateSchema = z.object({
  display_name: z
    .string()
    .max(120, "Display name must be 120 characters or fewer.")
    .optional()
    .default(""),
  timezone: z
    .string()
    .trim()
    .min(1, "Timezone is required.")
    .max(64, "Timezone must be 64 characters or fewer."),
  wellness_focus: z
    .string()
    .max(255, "Wellness focus must be 255 characters or fewer.")
    .optional()
    .default(""),
  preferred_check_in_time: timeStringSchema.optional().default(""),
  notifications_enabled: z.boolean().default(true),
});

export type ProfileUpdateFormValues = z.infer<typeof profileUpdateSchema>;

export const onboardingSchema = z
  .object({
    display_name: z
      .string()
      .max(120, "Display name must be 120 characters or fewer.")
      .optional()
      .default(""),
    timezone: z.string().trim().min(1, "Timezone is required.").max(64),
    wellness_focus: z
      .string()
      .max(255, "Wellness focus must be 255 characters or fewer.")
      .optional()
      .default(""),
    preferred_check_in_time: timeStringSchema.optional().default(""),
    notifications_enabled: z.boolean().default(true),
    daily_routine: dailyRoutineSchema,
    stressors: z.array(stressorSchema).default([]),
    complete: z.boolean().default(true),
  })
  .superRefine((data, ctx) => {
    const seen = new Set<string>();
    data.stressors.forEach((item, index) => {
      const normalized = item.name.trim().toLowerCase();
      if (normalized && seen.has(normalized)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["stressors", index, "name"],
          message: `Duplicate stressor "${item.name.trim()}".`,
        });
      }
      seen.add(normalized);
    });
  });

export type OnboardingFormValues = z.infer<typeof onboardingSchema>;
