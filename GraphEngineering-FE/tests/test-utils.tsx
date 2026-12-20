import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import type { ReactElement } from "react";
import { AuthProvider } from "@/components/providers/AuthProvider";
import { setStoredTokens } from "@/lib/auth/tokens";

export function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        gcTime: 0,
      },
      mutations: {
        retry: false,
      },
    },
  });
}

export function renderWithProviders(
  ui: ReactElement,
  options: { authenticated?: boolean } = {}
) {
  const { authenticated = true } = options;

  if (authenticated) {
    setStoredTokens({
      access: "test-access-token",
      refresh: "test-refresh-token",
    });
  }

  const queryClient = createTestQueryClient();

  return {
    queryClient,
    ...render(
      <QueryClientProvider client={queryClient}>
        <AuthProvider>{ui}</AuthProvider>
      </QueryClientProvider>
    ),
  };
}
