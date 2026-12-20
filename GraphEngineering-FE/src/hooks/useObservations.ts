import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { observationsApi } from "@/lib/api";
import type { ObservationFilters, ObservationInput } from "@/types";
import { queryKeys } from "./queryKeys";

export function useObservations(filters?: ObservationFilters, enabled = true) {
  return useQuery({
    queryKey: queryKeys.observations(filters),
    queryFn: () => observationsApi.list(filters),
    enabled,
  });
}

export function useObservationsRange(
  startDate?: string,
  endDate?: string,
  enabled = true
) {
  return useQuery({
    queryKey: queryKeys.observationsRange(startDate, endDate),
    queryFn: () =>
      observationsApi.listAllInRange({
        start_date: startDate,
        end_date: endDate,
      }),
    enabled,
  });
}

export function useCreateObservation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: ObservationInput) => observationsApi.create(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["observations"] });
    },
  });
}

export function useUpdateObservation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: Partial<ObservationInput>;
    }) => observationsApi.update(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["observations"] });
    },
  });
}

export function useDeleteObservation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => observationsApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["observations"] });
      queryClient.invalidateQueries({ queryKey: ["activities", "logs"] });
    },
  });
}
