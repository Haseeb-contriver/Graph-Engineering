"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import {
  Alert,
  Button,
  FieldError,
  FieldLabel,
  Input,
  Modal,
  Select,
  Textarea,
} from "@/components/ui";
import { useCreateGoal, useUpdateGoal } from "@/hooks/useGoals";
import { getErrorMessage } from "@/lib/api";
import {
  formatCategoryLabel,
  getTodayIsoDate,
  normalizeNullableString,
} from "@/lib/utils";
import {
  GOAL_CATEGORIES,
  GOAL_STATUSES,
  goalFormSchema,
  type GoalFormInput,
  type GoalFormValues,
} from "@/lib/validators/goals";
import type { Goal, GoalInput } from "@/types";

export function GoalFormModal({
  open,
  editingGoal,
  onClose,
}: {
  open: boolean;
  editingGoal: Goal | null;
  onClose: () => void;
}) {
  const createMutation = useCreateGoal();
  const updateMutation = useUpdateGoal();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<GoalFormInput, unknown, GoalFormValues>({
    resolver: zodResolver(goalFormSchema),
    defaultValues: {
      title: "",
      description: "",
      category: "wellness",
      status: "active",
      target_value: "",
      current_value: 0,
      unit: "",
      start_date: getTodayIsoDate(),
      target_date: "",
    },
  });

  useEffect(() => {
    setServerError(null);
    if (!open) return;

    if (!editingGoal) {
      reset({
        title: "",
        description: "",
        category: "wellness",
        status: "active",
        target_value: "",
        current_value: 0,
        unit: "",
        start_date: getTodayIsoDate(),
        target_date: "",
      });
      return;
    }

    reset({
      title: editingGoal.title,
      description: editingGoal.description || "",
      category: editingGoal.category,
      status: editingGoal.status,
      target_value:
        editingGoal.target_value !== null ? String(editingGoal.target_value) : "",
      current_value: Number(editingGoal.current_value) || 0,
      unit: editingGoal.unit || "",
      start_date: editingGoal.start_date,
      target_date: editingGoal.target_date || "",
    });
  }, [editingGoal, open, reset]);

  async function onSubmit(values: GoalFormValues) {
    setServerError(null);
    const payload: GoalInput = {
      title: values.title,
      description: values.description,
      category: values.category,
      status: values.status,
      target_value: values.target_value,
      current_value: values.current_value,
      unit: values.unit,
      start_date: values.start_date,
      target_date: normalizeNullableString(values.target_date),
    };

    try {
      if (editingGoal) {
        await updateMutation.mutateAsync({ id: editingGoal.id, payload });
      } else {
        await createMutation.mutateAsync(payload);
      }
      onClose();
    } catch (error) {
      setServerError(getErrorMessage(error, "Could not save goal."));
    }
  }

  const isPending = createMutation.isPending || updateMutation.isPending;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingGoal ? "Edit Wellness Goal" : "Create Personal Goal"}
      description="Set a realistic personal target and track progress at your own pace."
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {serverError ? <Alert variant="error">{serverError}</Alert> : null}

        <div>
          <FieldLabel htmlFor="goal-title" required>
            Goal title
          </FieldLabel>
          <Input
            id="goal-title"
            placeholder="e.g., Wind down screen-free 4 nights a week"
            hasError={Boolean(errors.title)}
            {...register("title")}
          />
          <FieldError message={errors.title?.message} />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <FieldLabel htmlFor="goal-category">Category</FieldLabel>
            <Select id="goal-category" {...register("category")}>
              {GOAL_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {formatCategoryLabel(category)}
                </option>
              ))}
            </Select>
          </div>

          <div>
            <FieldLabel htmlFor="goal-status">Status</FieldLabel>
            <Select id="goal-status" {...register("status")}>
              {GOAL_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {formatCategoryLabel(status)}
                </option>
              ))}
            </Select>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <FieldLabel htmlFor="goal-target-val">Target value</FieldLabel>
            <Input
              id="goal-target-val"
              type="number"
              step="0.01"
              min="0.01"
              placeholder="20"
              hasError={Boolean(errors.target_value)}
              {...register("target_value")}
            />
            <FieldError message={errors.target_value?.message} />
          </div>

          <div>
            <FieldLabel htmlFor="goal-current-val">Current value</FieldLabel>
            <Input
              id="goal-current-val"
              type="number"
              step="0.01"
              min="0"
              hasError={Boolean(errors.current_value)}
              {...register("current_value")}
            />
            <FieldError message={errors.current_value?.message} />
          </div>

          <div>
            <FieldLabel htmlFor="goal-unit">Unit</FieldLabel>
            <Input
              id="goal-unit"
              placeholder="e.g., sessions, hrs"
              hasError={Boolean(errors.unit)}
              {...register("unit")}
            />
            <FieldError message={errors.unit?.message} />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <FieldLabel htmlFor="goal-start-date" required>
              Start date
            </FieldLabel>
            <Input
              id="goal-start-date"
              type="date"
              hasError={Boolean(errors.start_date)}
              {...register("start_date")}
            />
            <FieldError message={errors.start_date?.message} />
          </div>

          <div>
            <FieldLabel htmlFor="goal-target-date">Target date</FieldLabel>
            <Input
              id="goal-target-date"
              type="date"
              hasError={Boolean(errors.target_date)}
              {...register("target_date")}
            />
            <FieldError message={errors.target_date?.message} />
          </div>
        </div>

        <div>
          <FieldLabel htmlFor="goal-description">Description</FieldLabel>
          <Textarea
            id="goal-description"
            placeholder="Why this goal matters to your wellbeing"
            {...register("description")}
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" isLoading={isPending}>
            {editingGoal ? "Update Goal" : "Create Goal"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
