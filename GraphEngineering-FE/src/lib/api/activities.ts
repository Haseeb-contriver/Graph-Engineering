import type {
  Activity,
  ActivityFilters,
  ActivityInput,
  ActivityLog,
  ActivityLogFilters,
  ActivityLogInput,
  PaginatedResponse,
} from "@/types";
import { apiRequest } from "./client";

export const activitiesApi = {
  listActivities(
    filters?: ActivityFilters
  ): Promise<PaginatedResponse<Activity>> {
    return apiRequest<PaginatedResponse<Activity>>("/activities/", {
      params: filters ? { ...filters } : undefined,
    });
  },

  createActivity(payload: ActivityInput): Promise<Activity> {
    return apiRequest<Activity>("/activities/", {
      method: "POST",
      body: payload,
    });
  },

  updateActivity(
    id: string,
    payload: Partial<ActivityInput>
  ): Promise<Activity> {
    return apiRequest<Activity>(`/activities/${id}/`, {
      method: "PATCH",
      body: payload,
    });
  },

  deleteActivity(id: string): Promise<void> {
    return apiRequest<void>(`/activities/${id}/`, {
      method: "DELETE",
    });
  },

  listLogs(
    filters?: ActivityLogFilters
  ): Promise<PaginatedResponse<ActivityLog>> {
    return apiRequest<PaginatedResponse<ActivityLog>>("/activities/logs/", {
      params: filters ? { ...filters } : undefined,
    });
  },

  async listAllLogsInRange(
    filters?: Omit<ActivityLogFilters, "page" | "page_size">
  ): Promise<ActivityLog[]> {
    const items: ActivityLog[] = [];
    let page = 1;
    const maxPages = 10;

    while (page <= maxPages) {
      const response = await this.listLogs({
        ...filters,
        page,
        page_size: 100,
      });
      items.push(...response.results);
      if (!response.next || items.length >= response.count) {
        break;
      }
      page += 1;
    }

    return items;
  },

  createLog(payload: ActivityLogInput): Promise<ActivityLog> {
    return apiRequest<ActivityLog>("/activities/logs/", {
      method: "POST",
      body: payload,
    });
  },

  updateLog(
    id: string,
    payload: Partial<ActivityLogInput>
  ): Promise<ActivityLog> {
    return apiRequest<ActivityLog>(`/activities/logs/${id}/`, {
      method: "PATCH",
      body: payload,
    });
  },

  deleteLog(id: string): Promise<void> {
    return apiRequest<void>(`/activities/logs/${id}/`, {
      method: "DELETE",
    });
  },
};
