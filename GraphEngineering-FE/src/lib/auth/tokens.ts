import type { AuthTokens } from "@/types";

const ACCESS_TOKEN_KEY = "mw_access_token";
const REFRESH_TOKEN_KEY = "mw_refresh_token";

let memoryTokens: AuthTokens | null = null;

type SessionExpiredListener = () => void;
const expiredListeners = new Set<SessionExpiredListener>();

function canUseStorage(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

export function getStoredTokens(): AuthTokens | null {
  if (canUseStorage()) {
    try {
      const access = window.localStorage.getItem(ACCESS_TOKEN_KEY);
      const refresh = window.localStorage.getItem(REFRESH_TOKEN_KEY);
      if (access && refresh) {
        memoryTokens = { access, refresh };
        return memoryTokens;
      }
      return null;
    } catch {
      return memoryTokens;
    }
  }
  return memoryTokens;
}

export function getAccessToken(): string | null {
  return getStoredTokens()?.access ?? null;
}

export function getRefreshToken(): string | null {
  return getStoredTokens()?.refresh ?? null;
}

export function setStoredTokens(tokens: AuthTokens): void {
  memoryTokens = { access: tokens.access, refresh: tokens.refresh };
  if (canUseStorage()) {
    try {
      window.localStorage.setItem(ACCESS_TOKEN_KEY, tokens.access);
      window.localStorage.setItem(REFRESH_TOKEN_KEY, tokens.refresh);
    } catch {
      // Fallback to in-memory storage if localStorage is restricted
    }
  }
}

export function clearStoredTokens(): void {
  memoryTokens = null;
  if (canUseStorage()) {
    try {
      window.localStorage.removeItem(ACCESS_TOKEN_KEY);
      window.localStorage.removeItem(REFRESH_TOKEN_KEY);
    } catch {
      // Ignore storage errors
    }
  }
}

export function subscribeSessionExpired(listener: SessionExpiredListener): () => void {
  expiredListeners.add(listener);
  return () => {
    expiredListeners.delete(listener);
  };
}

export function notifySessionExpired(): void {
  expiredListeners.forEach((listener) => {
    try {
      listener();
    } catch {
      // Never let a listener break notification dispatch
    }
  });
}
