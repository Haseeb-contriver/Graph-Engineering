import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { goalsApi } from "@/lib/api";
import type {
  GoalFilters,
  GoalInput,
  GoalProgressLogInput,
  GoalStatus,
} from "@/types";
import { queryKeys } from "./queryKeys";

export function useGoals(filters?: GoalFilters, enabled = true) {
  return useQuery({
    queryKey: queryKeys.goals(filters),
    queryFn: () => goalsApi.list(filters),
    enabled,
  });
}

export function useGoalProgress(goalId: string | null, enabled = true) {
  return useQuery({
    queryKey: queryKeys.goalProgress(goalId ?? "none"),
    queryFn: () => goalsApi.listProgress(goalId as string),
    enabled: Boolean(goalId) && enabled,
  });
}

export function useCreateGoal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: GoalInput) => goalsApi.create(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["goals"] });
    },
  });
}

export function useUpdateGoal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: Partial<GoalInput>;
    }) => goalsApi.update(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["goals"] });
    },
  });
}

export function useDeleteGoal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => goalsApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["goals"] });
    },
  });
}

export function useTransitionGoal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: GoalStatus }) =>
      goalsApi.transition(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["goals"] });
    },
  });
}

export function useCreateGoalProgress() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      goalId,
      payload,
    }: {
      goalId: string;
      payload: GoalProgressLogInput;
    }) => goalsApi.createProgress(goalId, payload),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["goals"] });
      queryClient.invalidateQueries({
        queryKey: queryKeys.goalProgress(variables.goalId),
      });
    },
  });
}

export function useDeleteGoalProgress() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ goalId, logId }: { goalId: string; logId: string }) =>
      goalsApi.deleteProgress(goalId, logId),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["goals"] });
      queryClient.invalidateQueries({
        queryKey: queryKeys.goalProgress(variables.goalId),
      });
    },
  });
}
