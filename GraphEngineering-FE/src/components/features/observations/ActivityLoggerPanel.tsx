"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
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
  Textarea,
} from "@/components/ui";
import {
  useActivities,
  useActivityLogs,
  useCreateActivity,
  useCreateActivityLog,
  useDeleteActivityLog,
} from "@/hooks/useActivities";
import { getErrorMessage } from "@/lib/api";
import {
  formatCategoryLabel,
  formatDisplayDate,
  getTodayIsoDate,
} from "@/lib/utils";
import {
  ACTIVITY_CATEGORIES,
  activityLogSchema,
  customActivitySchema,
  INTENSITY_LEVELS,
  type ActivityLogFormInput,
  type ActivityLogFormValues,
  type CustomActivityFormValues,
} from "@/lib/validators/activities";
import type { Observation } from "@/types";
import { z } from "zod";

type CustomActivityFormInput = z.input<typeof customActivitySchema>;

export function ActivityLoggerPanel({
  observations,
  linkedObservationId,
  onLinkedObservationChange,
}: {
  observations: Observation[];
  linkedObservationId: string;
  onLinkedObservationChange: (observationId: string) => void;
}) {
  const activitiesQuery = useActivities();
  const logsQuery = useActivityLogs({ page_size: 8 });
  const createActivityMutation = useCreateActivity();
  const createLogMutation = useCreateActivityLog();
  const deleteLogMutation = useDeleteActivityLog();

  const [showCustomForm, setShowCustomForm] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const activities = useMemo(
    () => activitiesQuery.data?.results ?? [],
    [activitiesQuery.data]
  );
  const logs = logsQuery.data?.results ?? [];

  const logForm = useForm<ActivityLogFormInput, unknown, ActivityLogFormValues>({
    resolver: zodResolver(activityLogSchema),
    defaultValues: {
      activity: "",
      observation: linkedObservationId || null,
      performed_date: getTodayIsoDate(),
      duration_minutes: 20,
      intensity: "moderate",
      notes: "",
    },
  });

  const customForm = useForm<
    CustomActivityFormInput,
    unknown,
    CustomActivityFormValues
  >({
    resolver: zodResolver(customActivitySchema),
    defaultValues: {
      name: "",
      category: "self_care",
      description: "",
      default_duration_minutes: 15,
    },
  });

  useEffect(() => {
    logForm.setValue("observation", linkedObservationId || null);
  }, [linkedObservationId, logForm]);

  useEffect(() => {
    if (activities.length > 0 && !logForm.getValues("activity")) {
      logForm.setValue("activity", activities[0].id);
    }
  }, [activities, logForm]);

  async function onSubmitLog(values: ActivityLogFormValues) {
    setFeedback(null);
    try {
      await createLogMutation.mutateAsync({
        activity: values.activity,
        observation: values.observation || null,
        performed_date: values.performed_date,
        duration_minutes: values.duration_minutes,
        intensity: values.intensity,
        notes: values.notes,
      });
      setFeedback({ type: "success", message: "Activity logged." });
      logForm.setValue("notes", "");
    } catch (error) {
      setFeedback({
        type: "error",
        message: getErrorMessage(error, "Could not log activity."),
      });
    }
  }

  async function onSubmitCustomActivity(values: CustomActivityFormValues) {
    setFeedback(null);
    try {
      const created = await createActivityMutation.mutateAsync({
        name: values.name,
        category: values.category,
        description: values.description,
        default_duration_minutes: values.default_duration_minutes,
      });
      logForm.setValue("activity", created.id);
      if (created.default_duration_minutes) {
        logForm.setValue("duration_minutes", created.default_duration_minutes);
      }
      customForm.reset();
      setShowCustomForm(false);
      setFeedback({
        type: "success",
        message: `Custom activity "${created.name}" created and selected.`,
      });
    } catch (error) {
      setFeedback({
        type: "error",
        message: getErrorMessage(error, "Could not create custom activity."),
      });
    }
  }

  return (
    <Card id="activities">
      <CardHeader className="flex-row items-center justify-between gap-2">
        <div>
          <CardTitle>Supportive Activities</CardTitle>
          <CardDescription>
            Log activities and optionally link them to a daily observation.
          </CardDescription>
        </div>
        <Button
          type="button"
          size="sm"
          variant="secondary"
          onClick={() => setShowCustomForm((prev) => !prev)}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          {showCustomForm ? "Close" : "Custom Activity"}
        </Button>
      </CardHeader>
      <CardContent className="space-y-5">
        {feedback ? (
          <Alert variant={feedback.type}>{feedback.message}</Alert>
        ) : null}

        {showCustomForm ? (
          <form
            onSubmit={customForm.handleSubmit(onSubmitCustomActivity)}
            className="space-y-3 rounded-lg border border-[#d7e2dd] bg-[#f7faf9] p-4"
            noValidate
          >
            <p className="text-xs font-semibold uppercase tracking-wide text-[#1f6f62]">
              Create Custom Activity
            </p>
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <FieldLabel htmlFor="custom-act-name" required>
                  Name
                </FieldLabel>
                <Input
                  id="custom-act-name"
                  placeholder="e.g., Evening Tea"
                  hasError={Boolean(customForm.formState.errors.name)}
                  {...customForm.register("name")}
                />
                <FieldError
                  message={customForm.formState.errors.name?.message}
                />
              </div>

              <div>
                <FieldLabel htmlFor="custom-act-cat">Category</FieldLabel>
                <Select
                  id="custom-act-cat"
                  {...customForm.register("category")}
                >
                  {ACTIVITY_CATEGORIES.map((category) => (
                    <option key={category} value={category}>
                      {formatCategoryLabel(category)}
                    </option>
                  ))}
                </Select>
              </div>

              <div>
                <FieldLabel htmlFor="custom-act-dur">
                  Default duration (min)
                </FieldLabel>
                <Input
                  id="custom-act-dur"
                  type="number"
                  min={1}
                  max={1440}
                  {...customForm.register("default_duration_minutes")}
                />
              </div>
            </div>

            <div>
              <FieldLabel htmlFor="custom-act-desc">Description</FieldLabel>
              <Input
                id="custom-act-desc"
                placeholder="Optional description"
                {...customForm.register("description")}
              />
            </div>

            <div className="flex justify-end">
              <Button
                type="submit"
                size="sm"
                isLoading={createActivityMutation.isPending}
              >
                Save Custom Activity
              </Button>
            </div>
          </form>
        ) : null}

        <form
          onSubmit={logForm.handleSubmit(onSubmitLog)}
          className="space-y-4"
          noValidate
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <FieldLabel htmlFor="act-log-activity" required>
                Activity
              </FieldLabel>
              <Select
                id="act-log-activity"
                hasError={Boolean(logForm.formState.errors.activity)}
                {...logForm.register("activity")}
              >
                <option value="">Select an activity...</option>
                {activities.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name} ({formatCategoryLabel(item.category)})
                    {item.is_system_default ? "" : " • Custom"}
                  </option>
                ))}
              </Select>
              <FieldError message={logForm.formState.errors.activity?.message} />
            </div>

            <div>
              <FieldLabel htmlFor="act-log-observation">
                Link to observation (optional)
              </FieldLabel>
              <Select
                id="act-log-observation"
                value={linkedObservationId}
                onChange={(e) => onLinkedObservationChange(e.target.value)}
              >
                <option value="">Not linked to an observation</option>
                {observations.map((obs) => (
                  <option key={obs.id} value={obs.id}>
                    {formatDisplayDate(obs.observed_date)}
                    {obs.mood_record
                      ? ` (Mood ${obs.mood_record.rating}/10)`
                      : ""}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <FieldLabel htmlFor="act-log-date" required>
                Performed date
              </FieldLabel>
              <Input
                id="act-log-date"
                type="date"
                hasError={Boolean(logForm.formState.errors.performed_date)}
                {...logForm.register("performed_date")}
              />
              <FieldError
                message={logForm.formState.errors.performed_date?.message}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <FieldLabel htmlFor="act-log-duration" required>
                  Duration (min)
                </FieldLabel>
                <Input
                  id="act-log-duration"
                  type="number"
                  min={1}
                  max={1440}
                  hasError={Boolean(logForm.formState.errors.duration_minutes)}
                  {...logForm.register("duration_minutes")}
                />
                <FieldError
                  message={logForm.formState.errors.duration_minutes?.message}
                />
              </div>

              <div>
                <FieldLabel htmlFor="act-log-intensity">Intensity</FieldLabel>
                <Select
                  id="act-log-intensity"
                  {...logForm.register("intensity")}
                >
                  {INTENSITY_LEVELS.map((level) => (
                    <option key={level} value={level}>
                      {formatCategoryLabel(level)}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
          </div>

          <div>
            <FieldLabel htmlFor="act-log-notes">Notes</FieldLabel>
            <Textarea
              id="act-log-notes"
              placeholder="Optional note on how this activity felt"
              {...logForm.register("notes")}
            />
          </div>

          <div className="flex justify-end">
            <Button type="submit" isLoading={createLogMutation.isPending}>
              Log Activity
            </Button>
          </div>
        </form>

        <div className="border-t border-[#edf2ef] pt-4">
          <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-[#4d625b]">
            Recent Activity Logs
          </h3>
          {logs.length === 0 ? (
            <p className="text-sm text-[#5a6d66]">
              No activity logs recorded yet.
            </p>
          ) : (
            <ul className="space-y-2.5">
              {logs.map((log) => (
                <li
                  key={log.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-[#edf2ef] bg-[#fafcfb] px-3 py-2.5"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-medium text-[#14221e]">
                        {log.activity_name}
                      </span>
                      <Badge variant="teal">
                        {formatCategoryLabel(log.activity_category)}
                      </Badge>
                      <Badge variant="neutral">{log.duration_minutes} min</Badge>
                      <Badge variant="slate">
                        {formatCategoryLabel(log.intensity)}
                      </Badge>
                    </div>
                    <p className="mt-0.5 text-xs text-[#5a6d66]">
                      {formatDisplayDate(log.performed_date)}
                      {log.observation ? " • Linked to observation" : ""}
                      {log.notes ? ` — ${log.notes}` : ""}
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label={`Delete activity log ${log.activity_name}`}
                    disabled={deleteLogMutation.isPending}
                    onClick={() => deleteLogMutation.mutate(log.id)}
                    className="rounded-md p-1.5 text-rose-700 hover:bg-rose-50"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
