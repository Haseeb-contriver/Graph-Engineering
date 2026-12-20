import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { careCircleApi } from "@/lib/api";
import type {
  CareCircleFilters,
  CareCircleInviteInput,
  CareCirclePermissionFlags,
} from "@/types";
import { queryKeys } from "./queryKeys";

export function useCareCircleMemberships(
  filters?: CareCircleFilters,
  enabled = true
) {
  return useQuery({
    queryKey: queryKeys.careCircle(filters),
    queryFn: () => careCircleApi.list({ page_size: 100, ...filters }),
    enabled,
  });
}

export function useInviteSupporter() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CareCircleInviteInput) =>
      careCircleApi.invite(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["care-circle"] });
    },
  });
}

export function useAcceptInvitation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => careCircleApi.accept(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["care-circle"] });
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });
}

export function useDeclineInvitation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => careCircleApi.decline(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["care-circle"] });
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });
}

export function useUpdateCareCirclePermissions() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: Partial<CareCirclePermissionFlags>;
    }) => careCircleApi.updatePermissions(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["care-circle"] });
    },
  });
}

export function useRevokeMembership() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => careCircleApi.revoke(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["care-circle"] });
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });
}

export function useSharedSummary(
  membershipId: string | null,
  params?: { start_date?: string; end_date?: string },
  enabled = true
) {
  return useQuery({
    queryKey: queryKeys.sharedSummary(membershipId ?? "none", params),
    queryFn: () => careCircleApi.getSharedSummary(membershipId as string, params),
    enabled: Boolean(membershipId) && enabled,
  });
}
