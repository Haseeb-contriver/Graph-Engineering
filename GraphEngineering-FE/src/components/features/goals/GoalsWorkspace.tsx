"use client";

import { ChevronDown, ChevronUp, Pencil, Plus, Target, Trash2 } from "lucide-react";
import { useState } from "react";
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
  EmptyState,
  FieldLabel,
  Input,
  Select,
  Spinner,
} from "@/components/ui";
import {
  useDeleteGoal,
  useGoals,
  useTransitionGoal,
} from "@/hooks/useGoals";
import { getErrorMessage } from "@/lib/api";
import {
  formatCategoryLabel,
  formatDisplayDate,
  formatNumber,
  toNumeric,
} from "@/lib/utils";
import {
  ALLOWED_GOAL_TRANSITIONS,
  GOAL_CATEGORIES,
  GOAL_STATUSES,
} from "@/lib/validators/goals";
import type { Goal, GoalCategory, GoalStatus } from "@/types";
import { GoalFormModal } from "./GoalFormModal";
import { GoalProgressPanel } from "./GoalProgressPanel";

function statusBadgeVariant(status: GoalStatus) {
  switch (status) {
    case "active":
      return "teal";
    case "completed":
      return "emerald";
    case "paused":
      return "amber";
    case "archived":
      return "slate";
  }
}

export function GoalsWorkspace() {
  const [statusFilter, setStatusFilter] = useState<GoalStatus | "">("");
  const [categoryFilter, setCategoryFilter] = useState<GoalCategory | "">("");
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const [expandedGoalId, setExpandedGoalId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const goalsQuery = useGoals({
    status: statusFilter || undefined,
    category: categoryFilter || undefined,
    search: search.trim() || undefined,
    page_size: 50,
  });

  const transitionMutation = useTransitionGoal();
  const deleteMutation = useDeleteGoal();

  const goals = goalsQuery.data?.results ?? [];

  async function handleTransition(goalId: string, nextStatus: GoalStatus) {
    setActionError(null);
    try {
      await transitionMutation.mutateAsync({ id: goalId, status: nextStatus });
    } catch (error) {
      setActionError(getErrorMessage(error, "Could not update goal status."));
    }
  }

  async function handleDelete(goalId: string) {
    setActionError(null);
    try {
      await deleteMutation.mutateAsync(goalId);
      if (expandedGoalId === goalId) setExpandedGoalId(null);
    } catch (error) {
      setActionError(getErrorMessage(error, "Could not delete goal."));
    }
  }

  return (
    <AppShell
      title="Personal Wellness Goals"
      subtitle="Create supportive goals, transition statuses, and track incremental progress"
      actions={
        <Button
          size="sm"
          onClick={() => {
            setEditingGoal(null);
            setModalOpen(true);
          }}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          New Goal
        </Button>
      }
    >
      <div className="space-y-6">
        {/* Filters */}
        <Card>
          <CardContent className="grid gap-3 pt-4 sm:grid-cols-3">
            <div>
              <FieldLabel htmlFor="goals-filter-status">Status</FieldLabel>
              <Select
                id="goals-filter-status"
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as GoalStatus | "")
                }
              >
                <option value="">All statuses</option>
                {GOAL_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {formatCategoryLabel(status)}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <FieldLabel htmlFor="goals-filter-category">Category</FieldLabel>
              <Select
                id="goals-filter-category"
                value={categoryFilter}
                onChange={(e) =>
                  setCategoryFilter(e.target.value as GoalCategory | "")
                }
              >
                <option value="">All categories</option>
                {GOAL_CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {formatCategoryLabel(category)}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <FieldLabel htmlFor="goals-filter-search">Search</FieldLabel>
              <Input
                id="goals-filter-search"
                type="search"
                placeholder="Search title or description..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </CardContent>
        </Card>

        {actionError ? <Alert variant="error">{actionError}</Alert> : null}

        {goalsQuery.isLoading ? (
          <Spinner label="Loading your goals..." />
        ) : goalsQuery.isError ? (
          <Alert variant="error">{getErrorMessage(goalsQuery.error)}</Alert>
        ) : goals.length === 0 ? (
          <EmptyState
            icon={Target}
            title="No wellness goals match these filters"
            description="Create a personal wellness goal to build sustainable routines and celebrate steady progress."
            action={
              <Button
                size="sm"
                onClick={() => {
                  setEditingGoal(null);
                  setModalOpen(true);
                }}
              >
                Create Your First Goal
              </Button>
            }
          />
        ) : (
          <div className="space-y-4">
            {goals.map((goal) => {
              const current = toNumeric(goal.current_value) ?? 0;
              const target = toNumeric(goal.target_value);
              const percent =
                target && target > 0
                  ? Math.min(100, Math.round((current / target) * 100))
                  : null;
              const allowedNext = ALLOWED_GOAL_TRANSITIONS[goal.status];
              const isExpanded = expandedGoalId === goal.id;

              return (
                <Card key={goal.id}>
                  <CardHeader className="flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <CardTitle>{goal.title}</CardTitle>
                        <Badge variant={statusBadgeVariant(goal.status)}>
                          {formatCategoryLabel(goal.status)}
                        </Badge>
                        <Badge variant="neutral">
                          {formatCategoryLabel(goal.category)}
                        </Badge>
                      </div>
                      {goal.description ? (
                        <CardDescription>{goal.description}</CardDescription>
                      ) : null}
                      <p className="text-xs text-[#5a6d66]">
                        Started {formatDisplayDate(goal.start_date)}
                        {goal.target_date
                          ? ` • Target ${formatDisplayDate(goal.target_date)}`
                          : ""}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setEditingGoal(goal);
                          setModalOpen(true);
                        }}
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        Edit
                      </Button>
                      <button
                        type="button"
                        aria-label={`Delete goal ${goal.title}`}
                        disabled={deleteMutation.isPending}
                        onClick={() => handleDelete(goal.id)}
                        className="rounded-lg p-2 text-rose-700 hover:bg-rose-50"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-4">
                    <div className="rounded-lg border border-[#edf2ef] bg-[#fafcfb] p-3">
                      <div className="flex items-center justify-between text-xs font-medium text-[#2b3f39]">
                        <span>
                          Progress: {formatNumber(goal.current_value, 2)}
                          {target !== null
                            ? ` / ${formatNumber(goal.target_value, 2)}`
                            : ""}{" "}
                          {goal.unit}
                        </span>
                        {percent !== null ? <span>{percent}%</span> : null}
                      </div>
                      {percent !== null ? (
                        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#e2ebe7]">
                          <div
                            className="h-full rounded-full bg-[#1f6f62]"
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                      ) : null}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-medium text-[#5a6d66]">
                          Transition to:
                        </span>
                        {allowedNext.map((nextStatus) => (
                          <Button
                            key={nextStatus}
                            size="sm"
                            variant="secondary"
                            disabled={transitionMutation.isPending}
                            onClick={() =>
                              handleTransition(goal.id, nextStatus)
                            }
                          >
                            {formatCategoryLabel(nextStatus)}
                          </Button>
                        ))}
                      </div>

                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          setExpandedGoalId(isExpanded ? null : goal.id)
                        }
                      >
                        {isExpanded ? (
                          <>
                            Hide Progress <ChevronUp className="h-3.5 w-3.5" />
                          </>
                        ) : (
                          <>
                            Log &amp; View Progress{" "}
                            <ChevronDown className="h-3.5 w-3.5" />
                          </>
                        )}
                      </Button>
                    </div>

                    {isExpanded ? <GoalProgressPanel goal={goal} /> : null}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      <GoalFormModal
        open={modalOpen}
        editingGoal={editingGoal}
        onClose={() => setModalOpen(false)}
      />
    </AppShell>
  );
}
