import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { profileApi } from "@/lib/api";
import type {
  DailyRoutineInput,
  OnboardingSubmissionInput,
  UserStressorInput,
  WellnessProfileUpdateInput,
} from "@/types";
import { queryKeys } from "./queryKeys";

export function useProfile(enabled = true) {
  return useQuery({
    queryKey: queryKeys.profile,
    queryFn: () => profileApi.getProfile(),
    enabled,
  });
}

export function useUpdateProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: WellnessProfileUpdateInput) =>
      profileApi.updateProfile(payload),
    onSuccess: (updated) => {
      queryClient.setQueryData(queryKeys.profile, updated);
      queryClient.invalidateQueries({ queryKey: queryKeys.onboarding });
    },
  });
}

export function useRoutine(enabled = true) {
  return useQuery({
    queryKey: queryKeys.routine,
    queryFn: () => profileApi.getRoutine(),
    enabled,
  });
}

export function useUpdateRoutine() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: DailyRoutineInput) =>
      profileApi.updateRoutine(payload),
    onSuccess: (updated) => {
      queryClient.setQueryData(queryKeys.routine, updated);
      queryClient.invalidateQueries({ queryKey: queryKeys.profile });
      queryClient.invalidateQueries({ queryKey: queryKeys.onboarding });
    },
  });
}

export function useStressors(enabled = true) {
  return useQuery({
    queryKey: queryKeys.stressors,
    queryFn: () => profileApi.listStressors({ page_size: 100 }),
    enabled,
  });
}

export function useCreateStressor() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: UserStressorInput) =>
      profileApi.createStressor(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.stressors });
      queryClient.invalidateQueries({ queryKey: queryKeys.profile });
      queryClient.invalidateQueries({ queryKey: queryKeys.onboarding });
    },
  });
}

export function useUpdateStressor() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: Partial<UserStressorInput>;
    }) => profileApi.updateStressor(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.stressors });
      queryClient.invalidateQueries({ queryKey: queryKeys.profile });
      queryClient.invalidateQueries({ queryKey: queryKeys.onboarding });
    },
  });
}

export function useDeleteStressor() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => profileApi.deleteStressor(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.stressors });
      queryClient.invalidateQueries({ queryKey: queryKeys.profile });
      queryClient.invalidateQueries({ queryKey: queryKeys.onboarding });
    },
  });
}

export function useOnboarding(enabled = true) {
  return useQuery({
    queryKey: queryKeys.onboarding,
    queryFn: () => profileApi.getOnboarding(),
    enabled,
  });
}

export function useSubmitOnboarding() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: OnboardingSubmissionInput) =>
      profileApi.submitOnboarding(payload),
    onSuccess: (state) => {
      queryClient.setQueryData(queryKeys.onboarding, state);
      queryClient.setQueryData(queryKeys.profile, state.profile);
      queryClient.invalidateQueries({ queryKey: queryKeys.routine });
      queryClient.invalidateQueries({ queryKey: queryKeys.stressors });
    },
  });
}
