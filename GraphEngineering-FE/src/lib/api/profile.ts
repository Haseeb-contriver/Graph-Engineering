import type {
  DailyRoutine,
  DailyRoutineInput,
  OnboardingState,
  OnboardingSubmissionInput,
  PaginatedResponse,
  UserStressor,
  UserStressorInput,
  WellnessProfile,
  WellnessProfileUpdateInput,
} from "@/types";
import { apiRequest } from "./client";

export const profileApi = {
  getProfile(): Promise<WellnessProfile> {
    return apiRequest<WellnessProfile>("/profile/");
  },

  updateProfile(payload: WellnessProfileUpdateInput): Promise<WellnessProfile> {
    return apiRequest<WellnessProfile>("/profile/", {
      method: "PATCH",
      body: payload,
    });
  },

  getRoutine(): Promise<DailyRoutine> {
    return apiRequest<DailyRoutine>("/profile/routine/");
  },

  updateRoutine(payload: DailyRoutineInput): Promise<DailyRoutine> {
    return apiRequest<DailyRoutine>("/profile/routine/", {
      method: "PATCH",
      body: payload,
    });
  },

  listStressors(params?: {
    page?: number;
    page_size?: number;
  }): Promise<PaginatedResponse<UserStressor>> {
    return apiRequest<PaginatedResponse<UserStressor>>("/profile/stressors/", {
      params,
    });
  },

  createStressor(payload: UserStressorInput): Promise<UserStressor> {
    return apiRequest<UserStressor>("/profile/stressors/", {
      method: "POST",
      body: payload,
    });
  },

  updateStressor(
    id: string,
    payload: Partial<UserStressorInput>
  ): Promise<UserStressor> {
    return apiRequest<UserStressor>(`/profile/stressors/${id}/`, {
      method: "PATCH",
      body: payload,
    });
  },

  deleteStressor(id: string): Promise<void> {
    return apiRequest<void>(`/profile/stressors/${id}/`, {
      method: "DELETE",
    });
  },

  getOnboarding(): Promise<OnboardingState> {
    return apiRequest<OnboardingState>("/onboarding/");
  },

  submitOnboarding(payload: OnboardingSubmissionInput): Promise<OnboardingState> {
    return apiRequest<OnboardingState>("/onboarding/", {
      method: "POST",
      body: payload,
    });
  },
};
