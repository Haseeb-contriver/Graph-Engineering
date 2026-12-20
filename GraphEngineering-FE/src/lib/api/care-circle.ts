import type {
  CareCircleFilters,
  CareCircleInviteInput,
  CareCircleMembership,
  CareCirclePermission,
  CareCirclePermissionFlags,
  PaginatedResponse,
  SharedSummaryResponse,
} from "@/types";
import { apiRequest } from "./client";

export const careCircleApi = {
  list(
    filters?: CareCircleFilters
  ): Promise<PaginatedResponse<CareCircleMembership>> {
    return apiRequest<PaginatedResponse<CareCircleMembership>>("/care-circle/", {
      params: filters ? { ...filters } : undefined,
    });
  },

  get(id: string): Promise<CareCircleMembership> {
    return apiRequest<CareCircleMembership>(`/care-circle/${id}/`);
  },

  invite(payload: CareCircleInviteInput): Promise<CareCircleMembership> {
    return apiRequest<CareCircleMembership>("/care-circle/invite/", {
      method: "POST",
      body: payload,
    });
  },

  accept(id: string): Promise<CareCircleMembership> {
    return apiRequest<CareCircleMembership>(`/care-circle/${id}/accept/`, {
      method: "POST",
    });
  },

  decline(id: string): Promise<CareCircleMembership> {
    return apiRequest<CareCircleMembership>(`/care-circle/${id}/decline/`, {
      method: "POST",
    });
  },

  getPermissions(id: string): Promise<CareCirclePermission> {
    return apiRequest<CareCirclePermission>(`/care-circle/${id}/permissions/`);
  },

  updatePermissions(
    id: string,
    payload: Partial<CareCirclePermissionFlags>
  ): Promise<CareCirclePermission> {
    return apiRequest<CareCirclePermission>(`/care-circle/${id}/permissions/`, {
      method: "PATCH",
      body: payload,
    });
  },

  revoke(id: string): Promise<CareCircleMembership> {
    return apiRequest<CareCircleMembership>(`/care-circle/${id}/revoke/`, {
      method: "POST",
    });
  },

  getSharedSummary(
    id: string,
    params?: { start_date?: string; end_date?: string }
  ): Promise<SharedSummaryResponse> {
    return apiRequest<SharedSummaryResponse>(
      `/care-circle/${id}/shared-summary/`,
      { params }
    );
  },
};
