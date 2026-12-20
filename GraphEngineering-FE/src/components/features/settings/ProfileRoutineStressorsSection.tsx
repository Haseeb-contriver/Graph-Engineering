"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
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
import {
  useCreateStressor,
  useDeleteStressor,
  useProfile,
  useRoutine,
  useStressors,
  useUpdateProfile,
  useUpdateRoutine,
  useUpdateStressor,
} from "@/hooks/useProfile";
import { getErrorMessage } from "@/lib/api";
import {
  formatCategoryLabel,
  getDefaultTimezone,
  getSupportedTimezones,
  normalizeNullableTime,
  toInputTime,
} from "@/lib/utils";
import {
  dailyRoutineSchema,
  profileUpdateSchema,
  STRESSOR_CATEGORIES,
  stressorSchema,
  type DailyRoutineFormValues,
  type ProfileUpdateFormValues,
  type StressorFormValues,
} from "@/lib/validators/profile";

type ProfileFormInput = z.input<typeof profileUpdateSchema>;
type RoutineFormInput = z.input<typeof dailyRoutineSchema>;
type StressorFormInput = z.input<typeof stressorSchema>;

export function ProfileRoutineStressorsSection() {
  const profileQuery = useProfile();
  const routineQuery = useRoutine();
  const stressorsQuery = useStressors();

  const updateProfileMutation = useUpdateProfile();
  const updateRoutineMutation = useUpdateRoutine();
  const createStressorMutation = useCreateStressor();
  const updateStressorMutation = useUpdateStressor();
  const deleteStressorMutation = useDeleteStressor();

  const [profileMsg, setProfileMsg] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const [routineMsg, setRoutineMsg] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const [stressorMsg, setStressorMsg] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const timezones = useMemo(() => getSupportedTimezones(), []);

  const profileForm = useForm<
    ProfileFormInput,
    unknown,
    ProfileUpdateFormValues
  >({
    resolver: zodResolver(profileUpdateSchema),
    defaultValues: {
      display_name: "",
      timezone: getDefaultTimezone(),
      wellness_focus: "",
      preferred_check_in_time: "",
      notifications_enabled: true,
    },
  });

  const routineForm = useForm<
    RoutineFormInput,
    unknown,
    DailyRoutineFormValues
  >({
    resolver: zodResolver(dailyRoutineSchema),
    defaultValues: {
      wake_time: "",
      sleep_time: "",
      target_sleep_hours: "",
      work_schedule: "",
      morning_routine: "",
      evening_routine: "",
      notes: "",
    },
  });

  const stressorForm = useForm<
    StressorFormInput,
    unknown,
    StressorFormValues
  >({
    resolver: zodResolver(stressorSchema),
    defaultValues: {
      name: "",
      category: "work",
      severity: 3,
      notes: "",
      is_active: true,
    },
  });

  useEffect(() => {
    const profile = profileQuery.data;
    if (!profile) return;
    profileForm.reset({
      display_name: profile.display_name || "",
      timezone: profile.timezone || getDefaultTimezone(),
      wellness_focus: profile.wellness_focus || "",
      preferred_check_in_time: toInputTime(profile.preferred_check_in_time),
      notifications_enabled: profile.notifications_enabled,
    });
  }, [profileQuery.data, profileForm]);

  useEffect(() => {
    const routine = routineQuery.data;
    if (!routine) return;
    routineForm.reset({
      wake_time: toInputTime(routine.wake_time),
      sleep_time: toInputTime(routine.sleep_time),
      target_sleep_hours:
        routine.target_sleep_hours !== null &&
        routine.target_sleep_hours !== undefined
          ? String(routine.target_sleep_hours)
          : "",
      work_schedule: routine.work_schedule || "",
      morning_routine: routine.morning_routine || "",
      evening_routine: routine.evening_routine || "",
      notes: routine.notes || "",
    });
  }, [routineQuery.data, routineForm]);

  async function onSaveProfile(values: ProfileUpdateFormValues) {
    setProfileMsg(null);
    try {
      await updateProfileMutation.mutateAsync({
        display_name: values.display_name,
        timezone: values.timezone,
        wellness_focus: values.wellness_focus,
        preferred_check_in_time: normalizeNullableTime(
          values.preferred_check_in_time
        ),
        notifications_enabled: values.notifications_enabled,
      });
      setProfileMsg({
        type: "success",
        message: "Wellness profile & notification preferences saved.",
      });
    } catch (error) {
      setProfileMsg({
        type: "error",
        message: getErrorMessage(error, "Could not update wellness profile."),
      });
    }
  }

  async function onSaveRoutine(values: DailyRoutineFormValues) {
    setRoutineMsg(null);
    try {
      await updateRoutineMutation.mutateAsync({
        wake_time: normalizeNullableTime(values.wake_time),
        sleep_time: normalizeNullableTime(values.sleep_time),
        target_sleep_hours: values.target_sleep_hours,
        work_schedule: values.work_schedule,
        morning_routine: values.morning_routine,
        evening_routine: values.evening_routine,
        notes: values.notes,
      });
      setRoutineMsg({
        type: "success",
        message: "Daily routine updated.",
      });
    } catch (error) {
      setRoutineMsg({
        type: "error",
        message: getErrorMessage(error, "Could not update daily routine."),
      });
    }
  }

  async function onAddStressor(values: StressorFormValues) {
    setStressorMsg(null);
    try {
      await createStressorMutation.mutateAsync({
        name: values.name,
        category: values.category,
        severity: values.severity,
        notes: values.notes,
        is_active: values.is_active,
      });
      stressorForm.reset({
        name: "",
        category: "work",
        severity: 3,
        notes: "",
        is_active: true,
      });
      setStressorMsg({ type: "success", message: "Stressor added." });
    } catch (error) {
      setStressorMsg({
        type: "error",
        message: getErrorMessage(error, "Could not add stressor."),
      });
    }
  }

  const stressors = stressorsQuery.data?.results ?? [];

  return (
    <div className="space-y-6">
      {/* Wellness Profile */}
      <Card>
        <CardHeader>
          <CardTitle>Wellness Profile &amp; Reminder Preferences</CardTitle>
          <CardDescription>
            Customize your display name, timezone, focus, and reminder toggle.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {profileQuery.isLoading ? (
            <Spinner label="Loading profile..." />
          ) : (
            <form
              onSubmit={profileForm.handleSubmit(onSaveProfile)}
              className="space-y-4"
              noValidate
            >
              {profileMsg ? (
                <Alert variant={profileMsg.type}>{profileMsg.message}</Alert>
              ) : null}

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <FieldLabel htmlFor="prof-display-name">
                    Display name
                  </FieldLabel>
                  <Input
                    id="prof-display-name"
                    {...profileForm.register("display_name")}
                  />
                </div>

                <div>
                  <FieldLabel htmlFor="prof-timezone" required>
                    Timezone
                  </FieldLabel>
                  <Select
                    id="prof-timezone"
                    {...profileForm.register("timezone")}
                  >
                    {timezones.map((tz) => (
                      <option key={tz} value={tz}>
                        {tz}
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="sm:col-span-2">
                  <FieldLabel htmlFor="prof-focus">Wellness focus</FieldLabel>
                  <Input
                    id="prof-focus"
                    {...profileForm.register("wellness_focus")}
                  />
                </div>

                <div>
                  <FieldLabel htmlFor="prof-checkin">
                    Preferred check-in time
                  </FieldLabel>
                  <Input
                    id="prof-checkin"
                    type="time"
                    {...profileForm.register("preferred_check_in_time")}
                  />
                </div>

                <div className="flex items-end pb-2">
                  <label className="inline-flex items-center gap-2 text-sm text-[#14221e]">
                    <input
                      type="checkbox"
                      className="h-4 w-4 rounded border-[#cdd9d4] text-[#1f6f62]"
                      {...profileForm.register("notifications_enabled")}
                    />
                    Enable supportive notifications
                  </label>
                </div>
              </div>

              <div className="flex justify-end">
                <Button
                  type="submit"
                  isLoading={updateProfileMutation.isPending}
                >
                  Save Profile
                </Button>
              </div>
            </form>
          )}
        </CardContent>
      </Card>

      {/* Daily Routine */}
      <Card>
        <CardHeader>
          <CardTitle>Daily Routine</CardTitle>
          <CardDescription>
            Update your target sleep hours, wake/sleep schedule, and daily
            habits.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {routineQuery.isLoading ? (
            <Spinner label="Loading routine..." />
          ) : (
            <form
              onSubmit={routineForm.handleSubmit(onSaveRoutine)}
              className="space-y-4"
              noValidate
            >
              {routineMsg ? (
                <Alert variant={routineMsg.type}>{routineMsg.message}</Alert>
              ) : null}

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <FieldLabel htmlFor="set-wake-time">Wake time</FieldLabel>
                  <Input
                    id="set-wake-time"
                    type="time"
                    {...routineForm.register("wake_time")}
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="set-sleep-time">Sleep time</FieldLabel>
                  <Input
                    id="set-sleep-time"
                    type="time"
                    {...routineForm.register("sleep_time")}
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="set-target-sleep">
                    Target sleep hours
                  </FieldLabel>
                  <Input
                    id="set-target-sleep"
                    type="number"
                    step="0.25"
                    min="1"
                    max="24"
                    hasError={Boolean(
                      routineForm.formState.errors.target_sleep_hours
                    )}
                    {...routineForm.register("target_sleep_hours")}
                  />
                  <FieldError
                    message={
                      routineForm.formState.errors.target_sleep_hours?.message
                    }
                  />
                </div>
              </div>

              <div>
                <FieldLabel htmlFor="set-work-schedule">
                  Work schedule
                </FieldLabel>
                <Input
                  id="set-work-schedule"
                  {...routineForm.register("work_schedule")}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <FieldLabel htmlFor="set-morning-routine">
                    Morning routine
                  </FieldLabel>
                  <Textarea
                    id="set-morning-routine"
                    {...routineForm.register("morning_routine")}
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="set-evening-routine">
                    Evening routine
                  </FieldLabel>
                  <Textarea
                    id="set-evening-routine"
                    {...routineForm.register("evening_routine")}
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <Button
                  type="submit"
                  isLoading={updateRoutineMutation.isPending}
                >
                  Save Routine
                </Button>
              </div>
            </form>
          )}
        </CardContent>
      </Card>

      {/* Baseline Stressors */}
      <Card>
        <CardHeader>
          <CardTitle>Baseline Stressors</CardTitle>
          <CardDescription>
            Add, pause, or remove recurring stressors you track.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {stressorMsg ? (
            <Alert variant={stressorMsg.type}>{stressorMsg.message}</Alert>
          ) : null}

          <form
            onSubmit={stressorForm.handleSubmit(onAddStressor)}
            className="grid gap-3 rounded-lg border border-[#dfe7e3] bg-[#fafcfb] p-4 sm:grid-cols-4 sm:items-end"
            noValidate
          >
            <div>
              <FieldLabel htmlFor="new-stressor-name" required>
                Stressor name
              </FieldLabel>
              <Input
                id="new-stressor-name"
                placeholder="e.g., Commute traffic"
                hasError={Boolean(stressorForm.formState.errors.name)}
                {...stressorForm.register("name")}
              />
              <FieldError
                message={stressorForm.formState.errors.name?.message}
              />
            </div>

            <div>
              <FieldLabel htmlFor="new-stressor-cat">Category</FieldLabel>
              <Select
                id="new-stressor-cat"
                {...stressorForm.register("category")}
              >
                {STRESSOR_CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {formatCategoryLabel(category)}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <FieldLabel htmlFor="new-stressor-sev">Severity (1–5)</FieldLabel>
              <Input
                id="new-stressor-sev"
                type="number"
                min={1}
                max={5}
                hasError={Boolean(stressorForm.formState.errors.severity)}
                {...stressorForm.register("severity")}
              />
              <FieldError
                message={stressorForm.formState.errors.severity?.message}
              />
            </div>

            <Button
              type="submit"
              isLoading={createStressorMutation.isPending}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add Stressor
            </Button>
          </form>

          {stressorsQuery.isLoading ? (
            <Spinner label="Loading stressors..." />
          ) : stressors.length === 0 ? (
            <p className="text-sm text-[#5a6d66]">
              No baseline stressors configured yet.
            </p>
          ) : (
            <ul className="space-y-2.5">
              {stressors.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#dfe7e3] bg-white px-4 py-3"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-medium text-[#14221e]">
                        {item.name}
                      </span>
                      <Badge variant="teal">
                        {formatCategoryLabel(item.category)}
                      </Badge>
                      <Badge variant="amber">Severity {item.severity}/5</Badge>
                      <Badge variant={item.is_active ? "emerald" : "slate"}>
                        {item.is_active ? "Active" : "Inactive"}
                      </Badge>
                    </div>
                    {item.notes ? (
                      <p className="mt-1 text-xs text-[#5a6d66]">{item.notes}</p>
                    ) : null}
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={updateStressorMutation.isPending}
                      onClick={() =>
                        updateStressorMutation.mutate({
                          id: item.id,
                          payload: { is_active: !item.is_active },
                        })
                      }
                    >
                      {item.is_active ? "Deactivate" : "Activate"}
                    </Button>
                    <button
                      type="button"
                      aria-label={`Delete stressor ${item.name}`}
                      disabled={deleteStressorMutation.isPending}
                      onClick={() => deleteStressorMutation.mutate(item.id)}
                      className="rounded-lg p-2 text-rose-700 hover:bg-rose-50"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
