import type {
  Goal,
  GoalFilters,
  GoalInput,
  GoalProgressLog,
  GoalProgressLogInput,
  GoalStatus,
  PaginatedResponse,
} from "@/types";
import { apiRequest } from "./client";

export const goalsApi = {
  list(filters?: GoalFilters): Promise<PaginatedResponse<Goal>> {
    return apiRequest<PaginatedResponse<Goal>>("/goals/", {
      params: filters ? { ...filters } : undefined,
    });
  },

  get(id: string): Promise<Goal> {
    return apiRequest<Goal>(`/goals/${id}/`);
  },

  create(payload: GoalInput): Promise<Goal> {
    return apiRequest<Goal>("/goals/", {
      method: "POST",
      body: payload,
    });
  },

  update(id: string, payload: Partial<GoalInput>): Promise<Goal> {
    return apiRequest<Goal>(`/goals/${id}/`, {
      method: "PATCH",
      body: payload,
    });
  },

  delete(id: string): Promise<void> {
    return apiRequest<void>(`/goals/${id}/`, {
      method: "DELETE",
    });
  },

  transition(id: string, status: GoalStatus): Promise<Goal> {
    return apiRequest<Goal>(`/goals/${id}/transition/`, {
      method: "POST",
      body: { status },
    });
  },

  listProgress(goalId: string): Promise<GoalProgressLog[]> {
    return apiRequest<GoalProgressLog[]>(`/goals/${goalId}/progress/`);
  },

  createProgress(
    goalId: string,
    payload: GoalProgressLogInput
  ): Promise<GoalProgressLog> {
    return apiRequest<GoalProgressLog>(`/goals/${goalId}/progress/`, {
      method: "POST",
      body: payload,
    });
  },

  deleteProgress(goalId: string, logId: string): Promise<void> {
    return apiRequest<void>(`/goals/${goalId}/progress/${logId}/`, {
      method: "DELETE",
    });
  },
};
