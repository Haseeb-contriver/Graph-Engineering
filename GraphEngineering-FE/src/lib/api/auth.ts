import type {
  HealthCheckResponse,
  LoginRequest,
  LoginResponse,
  RefreshTokenResponse,
  RegisterRequest,
  RegisterResponse,
  UpdateUserRequest,
  User,
} from "@/types";
import { apiRequest } from "./client";

export const authApi = {
  healthCheck(): Promise<HealthCheckResponse> {
    return apiRequest<HealthCheckResponse>("/health/", { auth: false });
  },

  register(payload: RegisterRequest): Promise<RegisterResponse> {
    return apiRequest<RegisterResponse>("/auth/register/", {
      method: "POST",
      body: payload,
      auth: false,
    });
  },

  login(payload: LoginRequest): Promise<LoginResponse> {
    return apiRequest<LoginResponse>("/auth/login/", {
      method: "POST",
      body: payload,
      auth: false,
    });
  },

  refresh(refresh: string): Promise<RefreshTokenResponse> {
    return apiRequest<RefreshTokenResponse>("/auth/refresh/", {
      method: "POST",
      body: { refresh },
      auth: false,
    });
  },

  logout(refresh: string): Promise<{ detail: string }> {
    return apiRequest<{ detail: string }>("/auth/logout/", {
      method: "POST",
      body: { refresh },
    });
  },

  getMe(): Promise<User> {
    return apiRequest<User>("/auth/me/");
  },

  updateMe(payload: UpdateUserRequest): Promise<User> {
    return apiRequest<User>("/auth/me/", {
      method: "PATCH",
      body: payload,
    });
  },

  deleteAccount(): Promise<void> {
    return apiRequest<void>("/auth/account/", {
      method: "DELETE",
    });
  },
};
