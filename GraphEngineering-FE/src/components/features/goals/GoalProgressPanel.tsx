"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Trash2 } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import {
  Alert,
  Button,
  FieldError,
  FieldLabel,
  Input,
  Spinner,
} from "@/components/ui";
import {
  useCreateGoalProgress,
  useDeleteGoalProgress,
  useGoalProgress,
} from "@/hooks/useGoals";
import { getErrorMessage } from "@/lib/api";
import {
  formatDisplayDate,
  formatNumber,
  getTodayIsoDate,
} from "@/lib/utils";
import {
  goalProgressSchema,
  type GoalProgressFormInput,
  type GoalProgressFormValues,
} from "@/lib/validators/goals";
import type { Goal } from "@/types";

export function GoalProgressPanel({ goal }: { goal: Goal }) {
  const progressQuery = useGoalProgress(goal.id);
  const createMutation = useCreateGoalProgress();
  const deleteMutation = useDeleteGoalProgress();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const isArchived = goal.status === "archived";

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<GoalProgressFormInput, unknown, GoalProgressFormValues>({
    resolver: zodResolver(goalProgressSchema),
    defaultValues: {
      logged_date: getTodayIsoDate(),
      value: 1,
      notes: "",
    },
  });

  async function onSubmit(values: GoalProgressFormValues) {
    setErrorMsg(null);
    try {
      await createMutation.mutateAsync({
        goalId: goal.id,
        payload: {
          logged_date: values.logged_date,
          value: values.value,
          notes: values.notes,
        },
      });
      reset({
        logged_date: getTodayIsoDate(),
        value: 1,
        notes: "",
      });
    } catch (error) {
      setErrorMsg(getErrorMessage(error, "Could not log progress."));
    }
  }

  const logs = progressQuery.data ?? [];

  return (
    <div className="mt-4 space-y-4 border-t border-[#e5ede9] pt-4">
      {errorMsg ? <Alert variant="error">{errorMsg}</Alert> : null}

      {isArchived ? (
        <Alert variant="warning">
          This goal is archived. Reactivate it to log new progress entries.
        </Alert>
      ) : (
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="grid gap-3 rounded-lg border border-[#e3ebe7] bg-white p-3 sm:grid-cols-4 sm:items-end"
          noValidate
        >
          <div>
            <FieldLabel htmlFor={`prog-date-${goal.id}`} required>
              Date
            </FieldLabel>
            <Input
              id={`prog-date-${goal.id}`}
              type="date"
              hasError={Boolean(errors.logged_date)}
              {...register("logged_date")}
            />
            <FieldError message={errors.logged_date?.message} />
          </div>

          <div>
            <FieldLabel htmlFor={`prog-val-${goal.id}`} required>
              {goal.unit ? `Increment (${goal.unit})` : "Increment"}
            </FieldLabel>
            <Input
              id={`prog-val-${goal.id}`}
              type="number"
              step="0.01"
              min="0.01"
              hasError={Boolean(errors.value)}
              {...register("value")}
            />
            <FieldError message={errors.value?.message} />
          </div>

          <div>
            <FieldLabel htmlFor={`prog-notes-${goal.id}`}>Notes</FieldLabel>
            <Input
              id={`prog-notes-${goal.id}`}
              placeholder="Optional note"
              {...register("notes")}
            />
          </div>

          <Button
            type="submit"
            size="md"
            isLoading={createMutation.isPending}
          >
            Add Progress
          </Button>
        </form>
      )}

      <div>
        <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#4d625b]">
          Progress History
        </h4>
        {progressQuery.isLoading ? (
          <Spinner label="Loading progress entries..." className="py-4" />
        ) : progressQuery.isError ? (
          <Alert variant="error">{getErrorMessage(progressQuery.error)}</Alert>
        ) : logs.length === 0 ? (
          <p className="text-xs text-[#5a6d66]">
            No progress entries logged for this goal yet.
          </p>
        ) : (
          <ul className="space-y-2">
            {logs.map((entry) => (
              <li
                key={entry.id}
                className="flex items-center justify-between gap-3 rounded-md border border-[#edf2ef] bg-white px-3 py-2 text-xs"
              >
                <div>
                  <span className="font-semibold text-[#1f6f62]">
                    +{formatNumber(entry.value, 2)} {goal.unit}
                  </span>{" "}
                  <span className="text-[#5a6d66]">
                    on {formatDisplayDate(entry.logged_date)}
                  </span>
                  {entry.notes ? (
                    <span className="text-[#2b3f39]"> — {entry.notes}</span>
                  ) : null}
                </div>
                <button
                  type="button"
                  aria-label={`Delete progress entry ${entry.id}`}
                  disabled={deleteMutation.isPending}
                  onClick={() =>
                    deleteMutation.mutate({ goalId: goal.id, logId: entry.id })
                  }
                  className="rounded p-1 text-rose-700 hover:bg-rose-50"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
