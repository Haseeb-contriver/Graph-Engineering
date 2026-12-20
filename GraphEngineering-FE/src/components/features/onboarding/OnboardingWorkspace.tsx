"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { AppShell } from "@/components/layout";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  FieldError,
  FieldLabel,
  Input,
  Select,
  Spinner,
  Textarea,
} from "@/components/ui";
import { useOnboarding, useSubmitOnboarding } from "@/hooks/useProfile";
import { getErrorMessage } from "@/lib/api";
import {
  formatCategoryLabel,
  formatDisplayDateTime,
  getDefaultTimezone,
  getSupportedTimezones,
  normalizeNullableTime,
  toInputTime,
} from "@/lib/utils";
import {
  onboardingSchema,
  STRESSOR_CATEGORIES,
  type OnboardingFormValues,
} from "@/lib/validators/profile";
import { z } from "zod";

type OnboardingFormInput = z.input<typeof onboardingSchema>;

export function OnboardingWorkspace() {
  const onboardingQuery = useOnboarding();
  const submitMutation = useSubmitOnboarding();
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const timezones = useMemo(() => getSupportedTimezones(), []);

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<OnboardingFormInput, unknown, OnboardingFormValues>({
    resolver: zodResolver(onboardingSchema),
    defaultValues: {
      display_name: "",
      timezone: getDefaultTimezone(),
      wellness_focus: "",
      preferred_check_in_time: "",
      notifications_enabled: true,
      daily_routine: {
        wake_time: "",
        sleep_time: "",
        target_sleep_hours: "",
        work_schedule: "",
        morning_routine: "",
        evening_routine: "",
        notes: "",
      },
      stressors: [],
      complete: true,
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "stressors",
  });

  useEffect(() => {
    const state = onboardingQuery.data;
    if (!state) return;
    const { profile } = state;
    reset({
      display_name: profile.display_name || "",
      timezone: profile.timezone || getDefaultTimezone(),
      wellness_focus: profile.wellness_focus || "",
      preferred_check_in_time: toInputTime(profile.preferred_check_in_time),
      notifications_enabled: profile.notifications_enabled,
      daily_routine: {
        wake_time: toInputTime(profile.daily_routine?.wake_time),
        sleep_time: toInputTime(profile.daily_routine?.sleep_time),
        target_sleep_hours:
          profile.daily_routine?.target_sleep_hours !== null &&
          profile.daily_routine?.target_sleep_hours !== undefined
            ? String(profile.daily_routine.target_sleep_hours)
            : "",
        work_schedule: profile.daily_routine?.work_schedule || "",
        morning_routine: profile.daily_routine?.morning_routine || "",
        evening_routine: profile.daily_routine?.evening_routine || "",
        notes: profile.daily_routine?.notes || "",
      },
      stressors: profile.stressors.map((item) => ({
        name: item.name,
        category: item.category,
        severity: item.severity,
        notes: item.notes,
        is_active: item.is_active,
      })),
      complete: true,
    });
  }, [onboardingQuery.data, reset]);

  async function saveOnboarding(values: OnboardingFormValues, complete: boolean) {
    setFeedback(null);
    try {
      const response = await submitMutation.mutateAsync({
        display_name: values.display_name,
        timezone: values.timezone,
        wellness_focus: values.wellness_focus,
        preferred_check_in_time: normalizeNullableTime(
          values.preferred_check_in_time
        ),
        notifications_enabled: values.notifications_enabled,
        daily_routine: {
          wake_time: normalizeNullableTime(values.daily_routine.wake_time),
          sleep_time: normalizeNullableTime(values.daily_routine.sleep_time),
          target_sleep_hours: values.daily_routine.target_sleep_hours,
          work_schedule: values.daily_routine.work_schedule,
          morning_routine: values.daily_routine.morning_routine,
          evening_routine: values.daily_routine.evening_routine,
          notes: values.daily_routine.notes,
        },
        stressors: values.stressors.map((s) => ({
          name: s.name.trim(),
          category: s.category,
          severity: s.severity,
          notes: s.notes,
          is_active: s.is_active,
        })),
        complete,
      });

      setFeedback({
        type: "success",
        message: response.onboarding_completed
          ? "Onboarding completed and saved to your wellness profile."
          : "Onboarding progress saved as draft.",
      });
    } catch (error) {
      setFeedback({
        type: "error",
        message: getErrorMessage(error, "Could not save onboarding settings."),
      });
    }
  }

  return (
    <AppShell
      title="Wellness Onboarding"
      subtitle="Configure your profile, daily routine, and baseline stressors"
    >
      {onboardingQuery.isLoading ? (
        <Spinner label="Loading onboarding configuration..." />
      ) : onboardingQuery.isError ? (
        <Alert variant="error">
          {getErrorMessage(onboardingQuery.error)}
        </Alert>
      ) : (
        <div className="space-y-6">
          {/* Status Banner */}
          <Card>
            <CardContent className="flex flex-wrap items-center justify-between gap-3 pt-4">
              <div className="flex items-center gap-3">
                <CheckCircle2
                  className={
                    onboardingQuery.data?.onboarding_completed
                      ? "h-5 w-5 text-emerald-600"
                      : "h-5 w-5 text-amber-600"
                  }
                  aria-hidden="true"
                />
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-[#14221e]">
                      Onboarding Status:
                    </span>
                    <Badge
                      variant={
                        onboardingQuery.data?.onboarding_completed
                          ? "emerald"
                          : "amber"
                      }
                    >
                      {onboardingQuery.data?.onboarding_completed
                        ? "Completed"
                        : "In Progress"}
                    </Badge>
                  </div>
                  {onboardingQuery.data?.onboarding_completed_at ? (
                    <p className="text-xs text-[#5a6d66]">
                      Completed on{" "}
                      {formatDisplayDateTime(
                        onboardingQuery.data.onboarding_completed_at
                      )}
                    </p>
                  ) : (
                    <p className="text-xs text-[#5a6d66]">
                      You can save a partial draft anytime or mark onboarding
                      complete.
                    </p>
                  )}
                </div>
              </div>
              <Link href="/">
                <Button variant="outline" size="sm">
                  Back to Dashboard
                </Button>
              </Link>
            </CardContent>
          </Card>

          {feedback ? (
            <Alert variant={feedback.type}>{feedback.message}</Alert>
          ) : null}

          <form
            onSubmit={handleSubmit((values) => saveOnboarding(values, true))}
            className="space-y-6"
            noValidate
          >
            {/* Wellness Profile Section */}
            <Card>
              <CardHeader>
                <CardTitle>1. Personal Wellness Profile</CardTitle>
                <CardDescription>
                  Share how you want your workspace personalized and when you
                  prefer gentle check-in reminders.
                </CardDescription>
              </CardHeader>
              <CardContent className="grid gap-4 sm:grid-cols-2">
                <div>
                  <FieldLabel htmlFor="onb-display-name">
                    Display name
                  </FieldLabel>
                  <Input
                    id="onb-display-name"
                    placeholder="e.g., Alex"
                    hasError={Boolean(errors.display_name)}
                    {...register("display_name")}
                  />
                  <FieldError message={errors.display_name?.message} />
                </div>

                <div>
                  <FieldLabel htmlFor="onb-timezone" required>
                    Timezone (IANA)
                  </FieldLabel>
                  <Select
                    id="onb-timezone"
                    hasError={Boolean(errors.timezone)}
                    {...register("timezone")}
                  >
                    {timezones.map((tz) => (
                      <option key={tz} value={tz}>
                        {tz}
                      </option>
                    ))}
                  </Select>
                  <FieldError message={errors.timezone?.message} />
                </div>

                <div className="sm:col-span-2">
                  <FieldLabel htmlFor="onb-wellness-focus">
                    Wellness focus
                  </FieldLabel>
                  <Input
                    id="onb-wellness-focus"
                    placeholder="e.g., Improving sleep consistency and daily stress recovery"
                    hasError={Boolean(errors.wellness_focus)}
                    {...register("wellness_focus")}
                  />
                  <FieldError message={errors.wellness_focus?.message} />
                </div>

                <div>
                  <FieldLabel htmlFor="onb-checkin-time">
                    Preferred check-in time
                  </FieldLabel>
                  <Input
                    id="onb-checkin-time"
                    type="time"
                    hasError={Boolean(errors.preferred_check_in_time)}
                    {...register("preferred_check_in_time")}
                  />
                  <FieldError
                    message={errors.preferred_check_in_time?.message}
                  />
                </div>

                <div className="flex items-end pb-2">
                  <label className="inline-flex items-center gap-2.5 text-sm text-[#14221e]">
                    <input
                      type="checkbox"
                      className="h-4 w-4 rounded border-[#cdd9d4] text-[#1f6f62] focus:ring-[#1f6f62]"
                      {...register("notifications_enabled")}
                    />
                    Enable supportive reminders &amp; Care Circle notifications
                  </label>
                </div>
              </CardContent>
            </Card>

            {/* Daily Routine Section */}
            <Card>
              <CardHeader>
                <CardTitle>2. Daily Routine Baseline</CardTitle>
                <CardDescription>
                  Optional schedule anchors for sleep, work, and wind-down
                  habits.
                </CardDescription>
              </CardHeader>
              <CardContent className="grid gap-4 sm:grid-cols-3">
                <div>
                  <FieldLabel htmlFor="onb-wake-time">Wake time</FieldLabel>
                  <Input
                    id="onb-wake-time"
                    type="time"
                    hasError={Boolean(errors.daily_routine?.wake_time)}
                    {...register("daily_routine.wake_time")}
                  />
                  <FieldError
                    message={errors.daily_routine?.wake_time?.message}
                  />
                </div>

                <div>
                  <FieldLabel htmlFor="onb-sleep-time">Sleep time</FieldLabel>
                  <Input
                    id="onb-sleep-time"
                    type="time"
                    hasError={Boolean(errors.daily_routine?.sleep_time)}
                    {...register("daily_routine.sleep_time")}
                  />
                  <FieldError
                    message={errors.daily_routine?.sleep_time?.message}
                  />
                </div>

                <div>
                  <FieldLabel htmlFor="onb-target-sleep">
                    Target sleep hours
                  </FieldLabel>
                  <Input
                    id="onb-target-sleep"
                    type="number"
                    step="0.25"
                    min="1"
                    max="24"
                    placeholder="7.5"
                    hasError={Boolean(errors.daily_routine?.target_sleep_hours)}
                    {...register("daily_routine.target_sleep_hours")}
                  />
                  <FieldError
                    message={errors.daily_routine?.target_sleep_hours?.message}
                  />
                </div>

                <div className="sm:col-span-3">
                  <FieldLabel htmlFor="onb-work-schedule">
                    Work or study schedule
                  </FieldLabel>
                  <Input
                    id="onb-work-schedule"
                    placeholder="e.g., Mon–Fri 9:00 AM – 5:30 PM"
                    hasError={Boolean(errors.daily_routine?.work_schedule)}
                    {...register("daily_routine.work_schedule")}
                  />
                  <FieldError
                    message={errors.daily_routine?.work_schedule?.message}
                  />
                </div>

                <div className="sm:col-span-3">
                  <FieldLabel htmlFor="onb-morning-routine">
                    Morning routine
                  </FieldLabel>
                  <Textarea
                    id="onb-morning-routine"
                    placeholder="e.g., Sunlight exposure, hydration, 10-minute walk"
                    {...register("daily_routine.morning_routine")}
                  />
                </div>

                <div className="sm:col-span-3">
                  <FieldLabel htmlFor="onb-evening-routine">
                    Evening wind-down routine
                  </FieldLabel>
                  <Textarea
                    id="onb-evening-routine"
                    placeholder="e.g., Dim lights at 10 PM, reading, screen-free buffer"
                    {...register("daily_routine.evening_routine")}
                  />
                </div>

                <div className="sm:col-span-3">
                  <FieldLabel htmlFor="onb-routine-notes">
                    Routine notes
                  </FieldLabel>
                  <Textarea
                    id="onb-routine-notes"
                    placeholder="Any additional routine context"
                    {...register("daily_routine.notes")}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Baseline Stressors Section */}
            <Card>
              <CardHeader className="flex-row items-center justify-between gap-3">
                <div>
                  <CardTitle>3. Baseline Stressors</CardTitle>
                  <CardDescription>
                    Identify recurring stressors and rate baseline intensity
                    (1–5).
                  </CardDescription>
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() =>
                    append({
                      name: "",
                      category: "work",
                      severity: 3,
                      notes: "",
                      is_active: true,
                    })
                  }
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Add Stressor
                </Button>
              </CardHeader>
              <CardContent className="space-y-4">
                {fields.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-[#cdd9d4] bg-[#fafcfb] px-4 py-6 text-center text-sm text-[#5a6d66]">
                    No baseline stressors added yet. Click &ldquo;Add
                    Stressor&rdquo; to track recurring stress areas.
                  </p>
                ) : (
                  fields.map((field, index) => (
                    <div
                      key={field.id}
                      className="rounded-lg border border-[#dfe7e3] bg-[#fafcfb] p-4"
                    >
                      <div className="mb-3 flex items-center justify-between">
                        <span className="text-xs font-semibold uppercase tracking-wide text-[#4d625b]">
                          Stressor #{index + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() => remove(index)}
                          aria-label={`Remove stressor ${index + 1}`}
                          className="inline-flex items-center gap-1 text-xs font-medium text-rose-700 hover:underline"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Remove
                        </button>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-3">
                        <div>
                          <FieldLabel
                            htmlFor={`stressor-name-${index}`}
                            required
                          >
                            Name
                          </FieldLabel>
                          <Input
                            id={`stressor-name-${index}`}
                            placeholder="e.g., Project deadlines"
                            hasError={Boolean(errors.stressors?.[index]?.name)}
                            {...register(`stressors.${index}.name`)}
                          />
                          <FieldError
                            message={errors.stressors?.[index]?.name?.message}
                          />
                        </div>

                        <div>
                          <FieldLabel htmlFor={`stressor-cat-${index}`}>
                            Category
                          </FieldLabel>
                          <Select
                            id={`stressor-cat-${index}`}
                            {...register(`stressors.${index}.category`)}
                          >
                            {STRESSOR_CATEGORIES.map((category) => (
                              <option key={category} value={category}>
                                {formatCategoryLabel(category)}
                              </option>
                            ))}
                          </Select>
                        </div>

                        <div>
                          <FieldLabel htmlFor={`stressor-sev-${index}`}>
                            Severity (1–5)
                          </FieldLabel>
                          <Input
                            id={`stressor-sev-${index}`}
                            type="number"
                            min={1}
                            max={5}
                            hasError={Boolean(
                              errors.stressors?.[index]?.severity
                            )}
                            {...register(`stressors.${index}.severity`)}
                          />
                          <FieldError
                            message={
                              errors.stressors?.[index]?.severity?.message
                            }
                          />
                        </div>

                        <div className="sm:col-span-2">
                          <FieldLabel htmlFor={`stressor-notes-${index}`}>
                            Notes
                          </FieldLabel>
                          <Input
                            id={`stressor-notes-${index}`}
                            placeholder="Optional context or early signs"
                            {...register(`stressors.${index}.notes`)}
                          />
                        </div>

                        <div className="flex items-end pb-2">
                          <label className="inline-flex items-center gap-2 text-sm text-[#14221e]">
                            <input
                              type="checkbox"
                              className="h-4 w-4 rounded border-[#cdd9d4] text-[#1f6f62]"
                              {...register(`stressors.${index}.is_active`)}
                            />
                            Currently active
                          </label>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            <div className="flex flex-wrap items-center justify-end gap-3">
              <Button
                type="button"
                variant="outline"
                isLoading={submitMutation.isPending}
                onClick={handleSubmit((values) => saveOnboarding(values, false))}
              >
                Save Draft
              </Button>
              <Button type="submit" isLoading={submitMutation.isPending}>
                Complete Onboarding
              </Button>
            </div>
          </form>
        </div>
      )}
    </AppShell>
  );
}
