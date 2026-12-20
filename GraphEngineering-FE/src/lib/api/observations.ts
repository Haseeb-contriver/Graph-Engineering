import type {
  Observation,
  ObservationFilters,
  ObservationInput,
  PaginatedResponse,
} from "@/types";
import { apiRequest } from "./client";

export const observationsApi = {
  list(filters?: ObservationFilters): Promise<PaginatedResponse<Observation>> {
    return apiRequest<PaginatedResponse<Observation>>("/observations/", {
      params: filters ? { ...filters } : undefined,
    });
  },

  async listAllInRange(
    filters?: Omit<ObservationFilters, "page" | "page_size">
  ): Promise<Observation[]> {
    const items: Observation[] = [];
    let page = 1;
    const maxPages = 10;

    while (page <= maxPages) {
      const response = await this.list({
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

  get(id: string): Promise<Observation> {
    return apiRequest<Observation>(`/observations/${id}/`);
  },

  create(payload: ObservationInput): Promise<Observation> {
    return apiRequest<Observation>("/observations/", {
      method: "POST",
      body: payload,
    });
  },

  update(id: string, payload: Partial<ObservationInput>): Promise<Observation> {
    return apiRequest<Observation>(`/observations/${id}/`, {
      method: "PATCH",
      body: payload,
    });
  },

  delete(id: string): Promise<void> {
    return apiRequest<void>(`/observations/${id}/`, {
      method: "DELETE",
    });
  },
};
