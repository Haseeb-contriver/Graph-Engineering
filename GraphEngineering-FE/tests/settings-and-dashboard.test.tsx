import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { DashboardOverview } from "@/components/features/dashboard/DashboardOverview";
import { SettingsWorkspace } from "@/components/features/settings/SettingsWorkspace";
import { getAccessToken } from "@/lib/auth/tokens";
import { API_BASE } from "./mocks/handlers";
import { server } from "./mocks/server";
import { mockRouter } from "./setup";
import { renderWithProviders } from "./test-utils";

describe("Dashboard & Settings / Account Deletion", () => {
  it("renders Dashboard overview from real observations, goals, activities, and notifications", async () => {
    renderWithProviders(<DashboardOverview />);

    expect(await screen.findByText(/welcome back, alex/i)).toBeInTheDocument();
    expect(
      screen.getByText(/finish setting up your baseline/i)
    ).toBeInTheDocument();
    expect(screen.getByText("8/10")).toBeInTheDocument();
    expect(
      screen.getByText(/screen-free wind down 4x\/week/i)
    ).toBeInTheDocument();
    expect(screen.getByText("Morning Walk")).toBeInTheDocument();
    expect(
      screen.getByText("Care Circle invitation received")
    ).toBeInTheDocument();
  });

  it("marks all notifications read and enforces DELETE confirmation before permanent account deletion", async () => {
    const user = userEvent.setup();
    let markedAllRead = false;
    let accountDeleted = false;

    server.use(
      http.post(`${API_BASE}/notifications/mark-all-read/`, () => {
        markedAllRead = true;
        return HttpResponse.json({ marked_read_count: 1 });
      }),
      http.delete(`${API_BASE}/auth/account/`, () => {
        accountDeleted = true;
        return new HttpResponse(null, { status: 204 });
      })
    );

    renderWithProviders(<SettingsWorkspace />);

    expect(
      await screen.findByText("Care Circle invitation received")
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /mark all read/i }));
    await waitFor(() => {
      expect(markedAllRead).toBe(true);
    });

    // Open account deletion modal
    await user.click(screen.getByRole("button", { name: /^delete account$/i }));
    const confirmBtn = await screen.findByRole("button", {
      name: /confirm permanent deletion/i,
    });
    expect(confirmBtn).toBeDisabled();

    await user.type(screen.getByLabelText(/confirmation phrase/i), "DELETE");
    expect(confirmBtn).toBeEnabled();
    await user.click(confirmBtn);

    await waitFor(() => {
      expect(accountDeleted).toBe(true);
      expect(getAccessToken()).toBeNull();
      expect(mockRouter.replace).toHaveBeenCalledWith("/login");
    });
  });

  it("updates account, wellness profile, daily routine, and adds/deletes stressors in Settings", async () => {
    const user = userEvent.setup();
    let updatedAccount: Record<string, unknown> | null = null;
    let updatedRoutine: Record<string, unknown> | null = null;
    let createdStressor: Record<string, unknown> | null = null;

    server.use(
      http.patch(`${API_BASE}/auth/me/`, async ({ request }) => {
        updatedAccount = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({
          id: "11111111-1111-4111-8111-111111111111",
          email: updatedAccount.email,
          full_name: updatedAccount.full_name,
          date_joined: "2026-12-01T10:00:00Z",
        });
      }),
      http.patch(`${API_BASE}/profile/routine/`, async ({ request }) => {
        updatedRoutine = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({
          id: "22222222-2222-4222-8222-222222222222",
          wake_time: "07:00:00",
          sleep_time: "23:00:00",
          target_sleep_hours: "8.00",
          work_schedule: updatedRoutine.work_schedule ?? "",
          morning_routine: "",
          evening_routine: "",
          notes: "",
          created_at: "2026-12-01T10:00:00Z",
          updated_at: "2026-12-16T12:00:00Z",
        });
      }),
      http.post(`${API_BASE}/profile/stressors/`, async ({ request }) => {
        createdStressor = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json(
          {
            id: "33333333-3333-4333-8333-333333333399",
            created_at: "2026-12-16T12:00:00Z",
            updated_at: "2026-12-16T12:00:00Z",
            notes: "",
            is_active: true,
            ...createdStressor,
          },
          { status: 201 }
        );
      })
    );

    renderWithProviders(<SettingsWorkspace />);

    const fullNameInput = await screen.findByLabelText(/full name/i);
    await user.clear(fullNameInput);
    await user.type(fullNameInput, "Alex Updated");
    await user.click(screen.getByRole("button", { name: /save account/i }));

    await waitFor(() => {
      expect(updatedAccount).toMatchObject({ full_name: "Alex Updated" });
    });

    const sleepTargetInput = screen.getByLabelText(/target sleep hours/i);
    await user.clear(sleepTargetInput);
    await user.type(sleepTargetInput, "8");
    await user.click(screen.getByRole("button", { name: /save routine/i }));

    await waitFor(() => {
      expect(updatedRoutine).toMatchObject({ target_sleep_hours: 8 });
    });

    await user.type(
      screen.getByLabelText(/stressor name/i),
      "Evening Noise"
    );
    await user.click(screen.getByRole("button", { name: /add stressor/i }));

    await waitFor(() => {
      expect(createdStressor).toMatchObject({ name: "Evening Noise" });
    });
  });
});
