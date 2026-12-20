import { z } from "zod";
import { getTomorrowIsoDate } from "@/lib/utils";
import type { GoalCategory, GoalStatus } from "@/types";

export const GOAL_CATEGORIES: readonly GoalCategory[] = [
  "sleep",
  "mood",
  "stress",
  "mindfulness",
  "movement",
  "social",
  "routine",
  "wellness",
  "other",
] as const;

export const GOAL_STATUSES: readonly GoalStatus[] = [
  "active",
  "paused",
  "completed",
  "archived",
] as const;

export const ALLOWED_GOAL_TRANSITIONS: Record<GoalStatus, readonly GoalStatus[]> = {
  active: ["paused", "completed", "archived"],
  paused: ["active", "completed", "archived"],
  completed: ["active", "archived"],
  archived: ["active"],
};

export const goalFormSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "Goal title is required.")
      .max(180, "Goal title must be 180 characters or fewer."),
    description: z.string().optional().default(""),
    category: z.enum([
      "sleep",
      "mood",
      "stress",
      "mindfulness",
      "movement",
      "social",
      "routine",
      "wellness",
      "other",
    ]),
    status: z.enum(["active", "paused", "completed", "archived"]).default("active"),
    target_value: z
      .union([z.string(), z.number(), z.null()])
      .optional()
      .transform((val) => {
        if (val === undefined || val === null || val === "") return null;
        const num = Number(val);
        return Number.isNaN(num) ? NaN : num;
      })
      .refine(
        (val) => val === null || (!Number.isNaN(val) && val >= 0.01),
        "Target value must be at least 0.01."
      ),
    current_value: z.coerce
      .number()
      .min(0, "Current value cannot be negative.")
      .default(0),
    unit: z
      .string()
      .max(40, "Unit must be 40 characters or fewer.")
      .optional()
      .default(""),
    start_date: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD format."),
    target_date: z
      .string()
      .trim()
      .refine(
        (val) => val === "" || /^\d{4}-\d{2}-\d{2}$/.test(val),
        "Use YYYY-MM-DD format."
      )
      .optional()
      .default(""),
  })
  .refine(
    (data) => !data.target_date || data.target_date >= data.start_date,
    {
      path: ["target_date"],
      message: "Target date cannot be earlier than start date.",
    }
  );

export type GoalFormValues = z.infer<typeof goalFormSchema>;
export type GoalFormInput = z.input<typeof goalFormSchema>;

export const goalProgressSchema = z.object({
  logged_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD format.")
    .refine(
      (date) => date <= getTomorrowIsoDate(),
      "Logged date cannot be in the future."
    ),
  value: z.coerce
    .number()
    .min(0.01, "Progress value must be greater than 0."),
  notes: z.string().optional().default(""),
});

export type GoalProgressFormValues = z.infer<typeof goalProgressSchema>;
export type GoalProgressFormInput = z.input<typeof goalProgressSchema>;
