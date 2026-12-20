"use client";

import { useQueryClient } from "@tanstack/react-query";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { authApi } from "@/lib/api";
import {
  clearStoredTokens,
  getRefreshToken,
  getStoredTokens,
  setStoredTokens,
  subscribeSessionExpired,
} from "@/lib/auth/tokens";
import type { LoginRequest, RegisterRequest, UpdateUserRequest, User } from "@/types";

export interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (credentials: LoginRequest) => Promise<User>;
  register: (payload: RegisterRequest) => Promise<User>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<User | null>;
  updateAccount: (payload: UpdateUserRequest) => Promise<User>;
  deleteAccount: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const resetSessionState = useCallback(() => {
    clearStoredTokens();
    setUser(null);
    queryClient.clear();
  }, [queryClient]);

  const refreshUser = useCallback(async (): Promise<User | null> => {
    const tokens = getStoredTokens();
    if (!tokens) {
      setUser(null);
      return null;
    }
    try {
      const me = await authApi.getMe();
      setUser(me);
      return me;
    } catch {
      resetSessionState();
      return null;
    }
  }, [resetSessionState]);

  useEffect(() => {
    let active = true;

    async function hydrate() {
      const tokens = getStoredTokens();
      if (!tokens) {
        if (active) {
          setUser(null);
          setIsLoading(false);
        }
        return;
      }

      try {
        const me = await authApi.getMe();
        if (active) {
          setUser(me);
        }
      } catch {
        if (active) {
          resetSessionState();
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    hydrate();

    const unsubscribe = subscribeSessionExpired(() => {
      if (active) {
        setUser(null);
        queryClient.clear();
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [queryClient, resetSessionState]);

  const login = useCallback(
    async (credentials: LoginRequest): Promise<User> => {
      const response = await authApi.login(credentials);
      setStoredTokens({
        access: response.access,
        refresh: response.refresh,
      });
      queryClient.clear();
      setUser(response.user);
      return response.user;
    },
    [queryClient]
  );

  const register = useCallback(
    async (payload: RegisterRequest): Promise<User> => {
      const response = await authApi.register(payload);
      setStoredTokens({
        access: response.access,
        refresh: response.refresh,
      });
      queryClient.clear();
      setUser(response.user);
      return response.user;
    },
    [queryClient]
  );

  const logout = useCallback(async (): Promise<void> => {
    const refresh = getRefreshToken();
    try {
      if (refresh) {
        await authApi.logout(refresh);
      }
    } catch {
      // Clear local session regardless of server response
    } finally {
      resetSessionState();
    }
  }, [resetSessionState]);

  const updateAccount = useCallback(
    async (payload: UpdateUserRequest): Promise<User> => {
      const updated = await authApi.updateMe(payload);
      setUser(updated);
      return updated;
    },
    []
  );

  const deleteAccount = useCallback(async (): Promise<void> => {
    await authApi.deleteAccount();
    resetSessionState();
  }, [resetSessionState]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isLoading,
      isAuthenticated: Boolean(user),
      login,
      register,
      logout,
      refreshUser,
      updateAccount,
      deleteAccount,
    }),
    [
      user,
      isLoading,
      login,
      register,
      logout,
      refreshUser,
      updateAccount,
      deleteAccount,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider.");
  }
  return ctx;
}
