import { z } from "zod";
import { getTomorrowIsoDate } from "@/lib/utils";

const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;
const timeOptionalRegex = /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/;

const optionalRating1To10 = z
  .union([z.string(), z.number(), z.null()])
  .optional()
  .transform((val) => {
    if (val === undefined || val === null || val === "") return null;
    const num = Number(val);
    return Number.isNaN(num) ? NaN : num;
  })
  .refine(
    (val) => val === null || (Number.isInteger(val) && val >= 1 && val <= 10),
    "Rating must be a whole number from 1 to 10."
  );

export const observationFormSchema = z
  .object({
    observed_date: z
      .string()
      .regex(isoDateRegex, "Use YYYY-MM-DD format.")
      .refine(
        (date) => date <= getTomorrowIsoDate(),
        "Observed date cannot be in the future."
      ),
    fatigue_level: optionalRating1To10,
    journal_text: z.string().optional().default(""),
    notes: z.string().optional().default(""),
    include_mood: z.boolean().default(true),
    mood_rating: optionalRating1To10,
    mood_label: z.string().max(64, "Label must be 64 characters or fewer.").optional().default(""),
    mood_notes: z.string().optional().default(""),
    include_stress: z.boolean().default(true),
    stress_rating: optionalRating1To10,
    stress_triggers: z
      .string()
      .max(255, "Triggers must be 255 characters or fewer.")
      .optional()
      .default(""),
    stress_notes: z.string().optional().default(""),
    include_energy: z.boolean().default(true),
    energy_rating: optionalRating1To10,
    energy_notes: z.string().optional().default(""),
    include_sleep: z.boolean().default(true),
    sleep_duration_hours: z
      .union([z.string(), z.number(), z.null()])
      .optional()
      .transform((val) => {
        if (val === undefined || val === null || val === "") return null;
        const num = Number(val);
        return Number.isNaN(num) ? NaN : num;
      }),
    sleep_quality_rating: optionalRating1To10,
    sleep_bedtime: z
      .string()
      .trim()
      .refine((v) => v === "" || timeOptionalRegex.test(v), "Use HH:MM time format.")
      .optional()
      .default(""),
    sleep_wake_time: z
      .string()
      .trim()
      .refine((v) => v === "" || timeOptionalRegex.test(v), "Use HH:MM time format.")
      .optional()
      .default(""),
    sleep_notes: z.string().optional().default(""),
  })
  .superRefine((data, ctx) => {
    if (data.include_mood && data.mood_rating === null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["mood_rating"],
        message: "Mood rating (1-10) is required when Mood is enabled.",
      });
    }
    if (data.include_stress && data.stress_rating === null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["stress_rating"],
        message: "Stress rating (1-10) is required when Stress is enabled.",
      });
    }
    if (data.include_energy && data.energy_rating === null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["energy_rating"],
        message: "Energy rating (1-10) is required when Energy is enabled.",
      });
    }
    if (data.include_sleep) {
      if (data.sleep_duration_hours === null) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["sleep_duration_hours"],
          message: "Sleep duration (0-24h) is required when Sleep is enabled.",
        });
      } else if (
        Number.isNaN(data.sleep_duration_hours) ||
        data.sleep_duration_hours < 0 ||
        data.sleep_duration_hours > 24
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["sleep_duration_hours"],
          message: "Sleep duration must be between 0 and 24 hours.",
        });
      }
    }
  });

export type ObservationFormValues = z.infer<typeof observationFormSchema>;
export type ObservationFormInput = z.input<typeof observationFormSchema>;
