"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import {
  Alert,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  FieldError,
  FieldLabel,
  Input,
  Textarea,
} from "@/components/ui";
import {
  useCreateObservation,
  useUpdateObservation,
} from "@/hooks/useObservations";
import { getErrorMessage } from "@/lib/api";
import {
  getTodayIsoDate,
  normalizeNullableTime,
  toInputTime,
} from "@/lib/utils";
import {
  observationFormSchema,
  type ObservationFormInput,
  type ObservationFormValues,
} from "@/lib/validators/observations";
import type { Observation, ObservationInput } from "@/types";

export function ObservationForm({
  editingObservation,
  onCancelEdit,
  onSaved,
}: {
  editingObservation: Observation | null;
  onCancelEdit: () => void;
  onSaved: (observation: Observation) => void;
}) {
  const createMutation = useCreateObservation();
  const updateMutation = useUpdateObservation();
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const {
    register,
    watch,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ObservationFormInput, unknown, ObservationFormValues>({
    resolver: zodResolver(observationFormSchema),
    defaultValues: {
      observed_date: getTodayIsoDate(),
      fatigue_level: "",
      journal_text: "",
      notes: "",
      include_mood: true,
      mood_rating: 6,
      mood_label: "",
      mood_notes: "",
      include_stress: true,
      stress_rating: 4,
      stress_triggers: "",
      stress_notes: "",
      include_energy: true,
      energy_rating: 6,
      energy_notes: "",
      include_sleep: false,
      sleep_duration_hours: "",
      sleep_quality_rating: "",
      sleep_bedtime: "",
      sleep_wake_time: "",
      sleep_notes: "",
    },
  });

  useEffect(() => {
    if (!editingObservation) {
      reset({
        observed_date: getTodayIsoDate(),
        fatigue_level: "",
        journal_text: "",
        notes: "",
        include_mood: true,
        mood_rating: 6,
        mood_label: "",
        mood_notes: "",
        include_stress: true,
        stress_rating: 4,
        stress_triggers: "",
        stress_notes: "",
        include_energy: true,
        energy_rating: 6,
        energy_notes: "",
        include_sleep: false,
        sleep_duration_hours: "",
        sleep_quality_rating: "",
        sleep_bedtime: "",
        sleep_wake_time: "",
        sleep_notes: "",
      });
      return;
    }

    reset({
      observed_date: editingObservation.observed_date,
      fatigue_level:
        editingObservation.fatigue_level !== null
          ? String(editingObservation.fatigue_level)
          : "",
      journal_text: editingObservation.journal_text || "",
      notes: editingObservation.notes || "",
      include_mood: Boolean(editingObservation.mood_record),
      mood_rating: editingObservation.mood_record?.rating ?? "",
      mood_label: editingObservation.mood_record?.label ?? "",
      mood_notes: editingObservation.mood_record?.notes ?? "",
      include_stress: Boolean(editingObservation.stress_record),
      stress_rating: editingObservation.stress_record?.rating ?? "",
      stress_triggers: editingObservation.stress_record?.triggers ?? "",
      stress_notes: editingObservation.stress_record?.notes ?? "",
      include_energy: Boolean(editingObservation.energy_record),
      energy_rating: editingObservation.energy_record?.rating ?? "",
      energy_notes: editingObservation.energy_record?.notes ?? "",
      include_sleep: Boolean(editingObservation.sleep_record),
      sleep_duration_hours:
        editingObservation.sleep_record?.duration_hours !== undefined
          ? String(editingObservation.sleep_record.duration_hours)
          : "",
      sleep_quality_rating:
        editingObservation.sleep_record?.quality_rating !== null &&
        editingObservation.sleep_record?.quality_rating !== undefined
          ? String(editingObservation.sleep_record.quality_rating)
          : "",
      sleep_bedtime: toInputTime(editingObservation.sleep_record?.bedtime),
      sleep_wake_time: toInputTime(editingObservation.sleep_record?.wake_time),
      sleep_notes: editingObservation.sleep_record?.notes ?? "",
    });
  }, [editingObservation, reset]);

  const includeMood = watch("include_mood");
  const includeStress = watch("include_stress");
  const includeEnergy = watch("include_energy");
  const includeSleep = watch("include_sleep");

  async function onSubmit(values: ObservationFormValues) {
    setFeedback(null);

    const payload: ObservationInput = {
      observed_date: values.observed_date,
      fatigue_level: values.fatigue_level,
      journal_text: values.journal_text,
      notes: values.notes,
      mood_record:
        values.include_mood && values.mood_rating !== null
          ? {
              rating: values.mood_rating,
              label: values.mood_label,
              notes: values.mood_notes,
            }
          : null,
      stress_record:
        values.include_stress && values.stress_rating !== null
          ? {
              rating: values.stress_rating,
              triggers: values.stress_triggers,
              notes: values.stress_notes,
            }
          : null,
      energy_record:
        values.include_energy && values.energy_rating !== null
          ? {
              rating: values.energy_rating,
              notes: values.energy_notes,
            }
          : null,
      sleep_record:
        values.include_sleep && values.sleep_duration_hours !== null
          ? {
              duration_hours: values.sleep_duration_hours,
              quality_rating: values.sleep_quality_rating,
              bedtime: normalizeNullableTime(values.sleep_bedtime),
              wake_time: normalizeNullableTime(values.sleep_wake_time),
              notes: values.sleep_notes,
            }
          : null,
    };

    try {
      const saved = editingObservation
        ? await updateMutation.mutateAsync({
            id: editingObservation.id,
            payload,
          })
        : await createMutation.mutateAsync(payload);

      setFeedback({
        type: "success",
        message: editingObservation
          ? "Observation updated."
          : "Daily check-in recorded.",
      });
      onSaved(saved);
      if (!editingObservation) {
        reset();
      }
    } catch (error) {
      setFeedback({
        type: "error",
        message: getErrorMessage(error, "Could not save observation."),
      });
    }
  }

  const isPending = createMutation.isPending || updateMutation.isPending;

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between gap-2">
        <div>
          <CardTitle>
            {editingObservation ? "Edit Observation" : "Daily Check-In & Journal"}
          </CardTitle>
          <CardDescription>
            Record mood, stress, energy, sleep, fatigue (1–10), and personal
            journal reflections.
          </CardDescription>
        </div>
        {editingObservation ? (
          <Button variant="ghost" size="sm" onClick={onCancelEdit}>
            Cancel edit
          </Button>
        ) : null}
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
          {feedback ? (
            <Alert variant={feedback.type}>{feedback.message}</Alert>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <FieldLabel htmlFor="obs-date" required>
                Observed date
              </FieldLabel>
              <Input
                id="obs-date"
                type="date"
                hasError={Boolean(errors.observed_date)}
                {...register("observed_date")}
              />
              <FieldError message={errors.observed_date?.message} />
            </div>

            <div>
              <FieldLabel htmlFor="obs-fatigue">
                Fatigue level (1–10, optional)
              </FieldLabel>
              <Input
                id="obs-fatigue"
                type="number"
                min={1}
                max={10}
                placeholder="e.g., 4"
                hasError={Boolean(errors.fatigue_level)}
                {...register("fatigue_level")}
              />
              <FieldError message={errors.fatigue_level?.message} />
            </div>
          </div>

          {/* Mood Section */}
          <div className="rounded-lg border border-[#dfe7e3] bg-[#fafcfb] p-4">
            <label className="flex items-center gap-2 text-sm font-semibold text-[#14221e]">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-[#cdd9d4] text-[#1f6f62]"
                {...register("include_mood")}
              />
              Include Mood Rating
            </label>
            {includeMood ? (
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <div>
                  <FieldLabel htmlFor="obs-mood-rating" required>
                    Mood rating (1–10)
                  </FieldLabel>
                  <Input
                    id="obs-mood-rating"
                    type="number"
                    min={1}
                    max={10}
                    hasError={Boolean(errors.mood_rating)}
                    {...register("mood_rating")}
                  />
                  <FieldError message={errors.mood_rating?.message} />
                </div>
                <div>
                  <FieldLabel htmlFor="obs-mood-label">
                    Qualitative mood label
                  </FieldLabel>
                  <Input
                    id="obs-mood-label"
                    placeholder="e.g., Calm, Grounded, Hopeful"
                    hasError={Boolean(errors.mood_label)}
                    {...register("mood_label")}
                  />
                  <FieldError message={errors.mood_label?.message} />
                </div>
              </div>
            ) : null}
          </div>

          {/* Stress Section */}
          <div className="rounded-lg border border-[#dfe7e3] bg-[#fafcfb] p-4">
            <label className="flex items-center gap-2 text-sm font-semibold text-[#14221e]">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-[#cdd9d4] text-[#1f6f62]"
                {...register("include_stress")}
              />
              Include Stress Rating
            </label>
            {includeStress ? (
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <div>
                  <FieldLabel htmlFor="obs-stress-rating" required>
                    Stress rating (1–10)
                  </FieldLabel>
                  <Input
                    id="obs-stress-rating"
                    type="number"
                    min={1}
                    max={10}
                    hasError={Boolean(errors.stress_rating)}
                    {...register("stress_rating")}
                  />
                  <FieldError message={errors.stress_rating?.message} />
                </div>
                <div>
                  <FieldLabel htmlFor="obs-stress-triggers">
                    Triggers (optional)
                  </FieldLabel>
                  <Input
                    id="obs-stress-triggers"
                    placeholder="e.g., Back-to-back meetings"
                    hasError={Boolean(errors.stress_triggers)}
                    {...register("stress_triggers")}
                  />
                  <FieldError message={errors.stress_triggers?.message} />
                </div>
              </div>
            ) : null}
          </div>

          {/* Energy Section */}
          <div className="rounded-lg border border-[#dfe7e3] bg-[#fafcfb] p-4">
            <label className="flex items-center gap-2 text-sm font-semibold text-[#14221e]">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-[#cdd9d4] text-[#1f6f62]"
                {...register("include_energy")}
              />
              Include Energy Rating
            </label>
            {includeEnergy ? (
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <div>
                  <FieldLabel htmlFor="obs-energy-rating" required>
                    Energy rating (1–10)
                  </FieldLabel>
                  <Input
                    id="obs-energy-rating"
                    type="number"
                    min={1}
                    max={10}
                    hasError={Boolean(errors.energy_rating)}
                    {...register("energy_rating")}
                  />
                  <FieldError message={errors.energy_rating?.message} />
                </div>
                <div>
                  <FieldLabel htmlFor="obs-energy-notes">
                    Energy notes
                  </FieldLabel>
                  <Input
                    id="obs-energy-notes"
                    placeholder="Optional energy context"
                    {...register("energy_notes")}
                  />
                </div>
              </div>
            ) : null}
          </div>

          {/* Sleep Section */}
          <div className="rounded-lg border border-[#dfe7e3] bg-[#fafcfb] p-4">
            <label className="flex items-center gap-2 text-sm font-semibold text-[#14221e]">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-[#cdd9d4] text-[#1f6f62]"
                {...register("include_sleep")}
              />
              Include Sleep Log
            </label>
            {includeSleep ? (
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <div>
                  <FieldLabel htmlFor="obs-sleep-duration" required>
                    Sleep duration (hours, 0–24)
                  </FieldLabel>
                  <Input
                    id="obs-sleep-duration"
                    type="number"
                    step="0.25"
                    min={0}
                    max={24}
                    placeholder="7.5"
                    hasError={Boolean(errors.sleep_duration_hours)}
                    {...register("sleep_duration_hours")}
                  />
                  <FieldError message={errors.sleep_duration_hours?.message} />
                </div>
                <div>
                  <FieldLabel htmlFor="obs-sleep-quality">
                    Sleep quality (1–10, optional)
                  </FieldLabel>
                  <Input
                    id="obs-sleep-quality"
                    type="number"
                    min={1}
                    max={10}
                    placeholder="8"
                    hasError={Boolean(errors.sleep_quality_rating)}
                    {...register("sleep_quality_rating")}
                  />
                  <FieldError message={errors.sleep_quality_rating?.message} />
                </div>
                <div>
                  <FieldLabel htmlFor="obs-sleep-bedtime">Bedtime</FieldLabel>
                  <Input
                    id="obs-sleep-bedtime"
                    type="time"
                    {...register("sleep_bedtime")}
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="obs-sleep-wake">Wake time</FieldLabel>
                  <Input
                    id="obs-sleep-wake"
                    type="time"
                    {...register("sleep_wake_time")}
                  />
                </div>
              </div>
            ) : null}
          </div>

          <div>
            <FieldLabel htmlFor="obs-journal">Journal entry</FieldLabel>
            <Textarea
              id="obs-journal"
              placeholder="Reflect on your day, routines, or what felt helpful..."
              {...register("journal_text")}
            />
          </div>

          <div>
            <FieldLabel htmlFor="obs-notes">Additional notes</FieldLabel>
            <Input
              id="obs-notes"
              placeholder="Optional quick note"
              {...register("notes")}
            />
          </div>

          <div className="flex justify-end gap-2">
            {editingObservation ? (
              <Button type="button" variant="outline" onClick={onCancelEdit}>
                Cancel
              </Button>
            ) : null}
            <Button type="submit" isLoading={isPending}>
              {editingObservation ? "Save Changes" : "Save Check-In"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
