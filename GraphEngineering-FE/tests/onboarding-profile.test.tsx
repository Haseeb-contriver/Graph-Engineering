import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { OnboardingWorkspace } from "@/components/features/onboarding/OnboardingWorkspace";
import { API_BASE } from "./mocks/handlers";
import { server } from "./mocks/server";
import { renderWithProviders } from "./test-utils";

describe("Onboarding & Profile Setup", () => {
  it("loads existing onboarding data, validates duplicate stressors, and submits onboarding payload", async () => {
    const user = userEvent.setup();
    let capturedPayload: Record<string, unknown> | null = null;

    server.use(
      http.post(`${API_BASE}/onboarding/`, async ({ request }) => {
        capturedPayload = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({
          onboarding_completed: true,
          onboarding_completed_at: "2026-12-16T12:00:00Z",
          profile: {
            id: "44444444-4444-4444-8444-444444444444",
            display_name: capturedPayload.display_name,
            timezone: capturedPayload.timezone,
            wellness_focus: capturedPayload.wellness_focus,
            preferred_check_in_time: null,
            support_preferences: {},
            notifications_enabled: true,
            onboarding_completed: true,
            onboarding_completed_at: "2026-12-16T12:00:00Z",
            daily_routine: null,
            stressors: [],
            created_at: "2026-12-01T10:00:00Z",
            updated_at: "2026-12-16T12:00:00Z",
          },
        });
      })
    );

    renderWithProviders(<OnboardingWorkspace />);

    const displayNameInput = await screen.findByLabelText(/display name/i);
    expect(displayNameInput).toHaveValue("Alex");
    expect(screen.getByText(/in progress/i)).toBeInTheDocument();

    // Test duplicate stressor validation
    await user.click(screen.getByRole("button", { name: /add stressor/i }));
    const nameInputs = screen.getAllByLabelText(/^name\s*\*/i);
    await user.type(nameInputs[1], "project deadlines");
    await user.click(
      screen.getByRole("button", { name: /complete onboarding/i })
    );

    expect(
      await screen.findByText(/duplicate stressor/i)
    ).toBeInTheDocument();
    expect(capturedPayload).toBeNull();

    // Fix duplicate stressor and submit
    await user.clear(nameInputs[1]);
    await user.type(nameInputs[1], "Late Night Screen Time");
    await user.clear(displayNameInput);
    await user.type(displayNameInput, "Alex R.");
    await user.click(
      screen.getByRole("button", { name: /complete onboarding/i })
    );

    await waitFor(() => {
      expect(capturedPayload).not.toBeNull();
    });

    expect(capturedPayload).toMatchObject({
      display_name: "Alex R.",
      complete: true,
      stressors: [
        expect.objectContaining({ name: "Project Deadlines" }),
        expect.objectContaining({ name: "Late Night Screen Time" }),
      ],
    });
    expect(
      await screen.findByText(/onboarding completed and saved/i)
    ).toBeInTheDocument();
  });
});
