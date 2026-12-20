import { env } from "@/lib/env";
import {
  clearStoredTokens,
  getAccessToken,
  getRefreshToken,
  notifySessionExpired,
  setStoredTokens,
} from "@/lib/auth/tokens";
import type { RefreshTokenResponse } from "@/types";
import { ApiError, parseApiError } from "./errors";

export type QueryParamValue = string | number | boolean | null | undefined;

export interface ApiRequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  params?: Record<string, QueryParamValue>;
  headers?: Record<string, string>;
  auth?: boolean;
  signal?: AbortSignal;
}

let inFlightRefreshPromise: Promise<string | null> | null = null;

export function resetRefreshFlightForTests(): void {
  inFlightRefreshPromise = null;
}

function buildUrl(
  path: string,
  params?: Record<string, QueryParamValue>
): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const url = new URL(`${env.apiBaseUrl}${normalizedPath}`);

  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        url.searchParams.set(key, String(value));
      }
    });
  }

  return url.toString();
}

async function parseResponseBody(response: Response): Promise<unknown> {
  if (response.status === 204) {
    return undefined;
  }
  const text = await response.text();
  if (!text) {
    return undefined;
  }
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return text;
  }
}

export async function refreshAccessToken(): Promise<string | null> {
  if (inFlightRefreshPromise) {
    return inFlightRefreshPromise;
  }

  const refresh = getRefreshToken();
  if (!refresh) {
    clearStoredTokens();
    notifySessionExpired();
    return null;
  }

  inFlightRefreshPromise = (async () => {
    try {
      const response = await fetch(buildUrl("/auth/refresh/"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({ refresh }),
      });

      const data = await parseResponseBody(response);
      if (!response.ok) {
        clearStoredTokens();
        notifySessionExpired();
        return null;
      }

      const payload = data as RefreshTokenResponse;
      if (!payload?.access) {
        clearStoredTokens();
        notifySessionExpired();
        return null;
      }

      setStoredTokens({
        access: payload.access,
        refresh: payload.refresh ?? refresh,
      });
      return payload.access;
    } catch {
      clearStoredTokens();
      notifySessionExpired();
      return null;
    } finally {
      inFlightRefreshPromise = null;
    }
  })();

  return inFlightRefreshPromise;
}

async function executeRequest<T>(
  path: string,
  options: ApiRequestOptions,
  hasRetried: boolean
): Promise<T> {
  const {
    method = "GET",
    body,
    params,
    headers = {},
    auth = true,
    signal,
  } = options;

  const requestHeaders: Record<string, string> = {
    Accept: "application/json",
    ...headers,
  };

  if (body !== undefined) {
    requestHeaders["Content-Type"] = "application/json";
  }

  if (auth) {
    const access = getAccessToken();
    if (access) {
      requestHeaders["Authorization"] = `Bearer ${access}`;
    }
  }

  const response = await fetch(buildUrl(path, params), {
    method,
    headers: requestHeaders,
    body: body !== undefined ? JSON.stringify(body) : undefined,
    signal,
  });

  if (response.status === 401 && auth && !hasRetried) {
    const refreshedAccess = await refreshAccessToken();
    if (refreshedAccess) {
      return executeRequest<T>(path, options, true);
    }
    const errData = await parseResponseBody(response);
    throw parseApiError(response.status, errData);
  }

  const parsed = await parseResponseBody(response);

  if (!response.ok) {
    throw parseApiError(response.status, parsed);
  }

  return parsed as T;
}

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {}
): Promise<T> {
  try {
    return await executeRequest<T>(path, options, false);
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    throw new ApiError(
      error instanceof Error ? error.message : "Network request failed.",
      0
    );
  }
}
