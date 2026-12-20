import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { LoginForm } from "@/components/features/auth/LoginForm";
import { RegisterForm } from "@/components/features/auth/RegisterForm";
import { AppShell } from "@/components/layout/AppShell";
import { apiRequest } from "@/lib/api";
import {
  getAccessToken,
  getRefreshToken,
  setStoredTokens,
  subscribeSessionExpired,
} from "@/lib/auth/tokens";
import { API_BASE } from "./mocks/handlers";
import { mockUser } from "./mocks/fixtures";
import { server } from "./mocks/server";
import { mockRouter } from "./setup";
import { renderWithProviders } from "./test-utils";

describe("Auth & JWT Refresh Flow", () => {
  it("automatically refreshes expired access token once across concurrent 401 requests and rotates tokens", async () => {
    setStoredTokens({
      access: "expired-access",
      refresh: "initial-refresh",
    });

    let refreshCalls = 0;
    server.use(
      http.post(`${API_BASE}/auth/refresh/`, async ({ request }) => {
        refreshCalls += 1;
        const body = (await request.json()) as { refresh: string };
        expect(body.refresh).toBe("initial-refresh");
        return HttpResponse.json({
          access: "fresh-access-token",
          refresh: "rotated-refresh-token",
        });
      }),
      http.get(`${API_BASE}/auth/me/`, ({ request }) => {
        const auth = request.headers.get("Authorization");
        if (auth === "Bearer fresh-access-token") {
          return HttpResponse.json(mockUser);
        }
        return HttpResponse.json({ detail: "Token expired" }, { status: 401 });
      }),
      http.get(`${API_BASE}/notifications/unread-count/`, ({ request }) => {
        const auth = request.headers.get("Authorization");
        if (auth === "Bearer fresh-access-token") {
          return HttpResponse.json({ unread_count: 3 });
        }
        return HttpResponse.json({ detail: "Token expired" }, { status: 401 });
      })
    );

    const [me, unread] = await Promise.all([
      apiRequest<typeof mockUser>("/auth/me/"),
      apiRequest<{ unread_count: number }>("/notifications/unread-count/"),
    ]);

    expect(refreshCalls).toBe(1);
    expect(me.email).toBe(mockUser.email);
    expect(unread.unread_count).toBe(3);
    expect(getAccessToken()).toBe("fresh-access-token");
    expect(getRefreshToken()).toBe("rotated-refresh-token");
  });

  it("clears tokens and triggers session expiry when refresh token is rejected", async () => {
    setStoredTokens({
      access: "expired-access",
      refresh: "revoked-refresh",
    });

    let expiredNotified = false;
    const unsubscribe = subscribeSessionExpired(() => {
      expiredNotified = true;
    });

    server.use(
      http.get(`${API_BASE}/auth/me/`, () =>
        HttpResponse.json({ detail: "Unauthorized" }, { status: 401 })
      ),
      http.post(`${API_BASE}/auth/refresh/`, () =>
        HttpResponse.json({ detail: "Refresh token blacklisted" }, { status: 401 })
      )
    );

    await expect(apiRequest("/auth/me/")).rejects.toMatchObject({ status: 401 });
    expect(expiredNotified).toBe(true);
    expect(getAccessToken()).toBeNull();
    expect(getRefreshToken()).toBeNull();
    unsubscribe();
  });

  it("validates and submits LoginForm, saving JWT tokens and navigating home", async () => {
    const user = userEvent.setup();
    renderWithProviders(<LoginForm />, { authenticated: false });

    await user.type(screen.getByLabelText(/email/i), "alex@example.com");
    await user.type(screen.getByLabelText(/password/i), "StrongPass123!");
    await user.click(screen.getByRole("button", { name: /sign in/i }));

    await waitFor(() => {
      expect(getAccessToken()).toBe("access-token-initial");
      expect(getRefreshToken()).toBe("refresh-token-initial");
      expect(mockRouter.replace).toHaveBeenCalledWith("/");
    });
  });

  it("validates password confirmation on RegisterForm and redirects to onboarding", async () => {
    const user = userEvent.setup();
    renderWithProviders(<RegisterForm />, { authenticated: false });

    await user.type(screen.getByLabelText(/full name/i), "Alex Rivera");
    await user.type(screen.getByLabelText(/^email/i), "alex@example.com");
    await user.type(screen.getByLabelText(/^password\s*\*/i), "StrongPass123!");
    await user.type(screen.getByLabelText(/confirm password/i), "Mismatch123!");
    await user.click(screen.getByRole("button", { name: /create account/i }));

    expect(await screen.findByText(/passwords do not match/i)).toBeInTheDocument();

    await user.clear(screen.getByLabelText(/confirm password/i));
    await user.type(screen.getByLabelText(/confirm password/i), "StrongPass123!");
    await user.click(screen.getByRole("button", { name: /create account/i }));

    await waitFor(() => {
      expect(getAccessToken()).toBe("access-token-registered");
      expect(mockRouter.replace).toHaveBeenCalledWith("/onboarding");
    });
  });

  it("redirects unauthenticated users via AuthGuard and renders unread badge + logout in AppShell", async () => {
    renderWithProviders(
      <AppShell title="Test Page">
        <div>Protected content</div>
      </AppShell>,
      { authenticated: false }
    );

    await waitFor(() => {
      expect(mockRouter.replace).toHaveBeenCalledWith("/login");
    });
    expect(screen.queryByText("Protected content")).not.toBeInTheDocument();
  });

  it("displays unread notification badge and signs out cleanly", async () => {
    const user = userEvent.setup();
    let logoutCalled = false;

    server.use(
      http.post(`${API_BASE}/auth/logout/`, () => {
        logoutCalled = true;
        return HttpResponse.json({ detail: "Successfully logged out." });
      })
    );

    renderWithProviders(
      <AppShell title="Protected View">
        <div>Protected content</div>
      </AppShell>,
      { authenticated: true }
    );

    expect(await screen.findByText("Protected content")).toBeInTheDocument();
    expect(
      await screen.findByTestId("unread-notification-badge")
    ).toHaveTextContent("1");

    await user.click(screen.getByRole("button", { name: /sign out/i }));

    await waitFor(() => {
      expect(logoutCalled).toBe(true);
      expect(getAccessToken()).toBeNull();
      expect(mockRouter.replace).toHaveBeenCalledWith("/login");
    });
  });
});
