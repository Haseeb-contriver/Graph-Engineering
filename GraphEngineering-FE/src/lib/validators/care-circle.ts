import { z } from "zod";
import type { CareCirclePermissionFlags } from "@/types";

export const CARE_CIRCLE_PERMISSION_META: Array<{
  key: keyof CareCirclePermissionFlags;
  label: string;
  description: string;
}> = [
  {
    key: "allow_mood",
    label: "Mood Ratings",
    description: "Share mood ratings (1-10) and qualitative mood labels.",
  },
  {
    key: "allow_stress",
    label: "Stress Ratings & Triggers",
    description: "Share daily stress ratings and listed triggers.",
  },
  {
    key: "allow_energy",
    label: "Energy & Fatigue",
    description: "Share daily energy ratings and fatigue levels.",
  },
  {
    key: "allow_sleep",
    label: "Sleep Logs",
    description: "Share sleep duration, sleep quality, and sleep timing.",
  },
  {
    key: "allow_activities",
    label: "Wellness Activities",
    description: "Share logged supportive activities, duration, and intensity.",
  },
  {
    key: "allow_goals",
    label: "Personal Goals",
    description: "Share non-archived wellness goals and progress values.",
  },
  {
    key: "allow_journals",
    label: "Journal Entries & Notes",
    description: "Share personal observation journal text and activity notes.",
  },
];

export const DEFAULT_CARE_CIRCLE_PERMISSIONS: CareCirclePermissionFlags = {
  allow_mood: false,
  allow_stress: false,
  allow_energy: false,
  allow_sleep: false,
  allow_activities: false,
  allow_goals: false,
  allow_journals: false,
};

export const careCirclePermissionsSchema = z.object({
  allow_mood: z.boolean().default(false),
  allow_stress: z.boolean().default(false),
  allow_energy: z.boolean().default(false),
  allow_sleep: z.boolean().default(false),
  allow_activities: z.boolean().default(false),
  allow_goals: z.boolean().default(false),
  allow_journals: z.boolean().default(false),
});

export const careCircleInviteSchema = z.object({
  supporter_email: z
    .string()
    .trim()
    .min(1, "Supporter email is required.")
    .email("Enter a valid supporter email address."),
  relationship_label: z
    .string()
    .max(80, "Relationship label must be 80 characters or fewer.")
    .optional()
    .default(""),
  permissions: careCirclePermissionsSchema.default(DEFAULT_CARE_CIRCLE_PERMISSIONS),
});

export type CareCircleInviteFormValues = z.infer<typeof careCircleInviteSchema>;
export type CareCircleInviteFormInput = z.input<typeof careCircleInviteSchema>;
