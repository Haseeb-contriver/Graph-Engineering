import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { activitiesApi } from "@/lib/api";
import type {
  ActivityFilters,
  ActivityInput,
  ActivityLogFilters,
  ActivityLogInput,
} from "@/types";
import { queryKeys } from "./queryKeys";

export function useActivities(filters?: ActivityFilters, enabled = true) {
  return useQuery({
    queryKey: queryKeys.activities(filters),
    queryFn: () =>
      activitiesApi.listActivities({ page_size: 100, ...filters }),
    enabled,
  });
}

export function useCreateActivity() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: ActivityInput) =>
      activitiesApi.createActivity(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["activities", "catalog"] });
    },
  });
}

export function useDeleteActivity() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => activitiesApi.deleteActivity(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["activities"] });
    },
  });
}

export function useActivityLogs(filters?: ActivityLogFilters, enabled = true) {
  return useQuery({
    queryKey: queryKeys.activityLogs(filters),
    queryFn: () => activitiesApi.listLogs(filters),
    enabled,
  });
}

export function useActivityLogsRange(
  startDate?: string,
  endDate?: string,
  enabled = true
) {
  return useQuery({
    queryKey: queryKeys.activityLogsRange(startDate, endDate),
    queryFn: () =>
      activitiesApi.listAllLogsInRange({
        start_date: startDate,
        end_date: endDate,
      }),
    enabled,
  });
}

export function useCreateActivityLog() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: ActivityLogInput) => activitiesApi.createLog(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["activities", "logs"] });
    },
  });
}

export function useDeleteActivityLog() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => activitiesApi.deleteLog(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["activities", "logs"] });
    },
  });
}
