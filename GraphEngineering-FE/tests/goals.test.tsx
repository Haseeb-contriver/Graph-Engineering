import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { GoalsWorkspace } from "@/components/features/goals/GoalsWorkspace";
import { API_BASE, paginated } from "./mocks/handlers";
import { mockGoals } from "./mocks/fixtures";
import { server } from "./mocks/server";
import { renderWithProviders } from "./test-utils";

describe("Goals Lifecycle, Transitions & Progress", () => {
  it("creates a goal, transitions status, and logs/deletes progress entries", async () => {
    const user = userEvent.setup();
    let createdGoalPayload: Record<string, unknown> | null = null;
    let transitionedStatus: string | null = null;
    let progressDeleted = false;

    server.use(
      http.post(`${API_BASE}/goals/`, async ({ request }) => {
        createdGoalPayload = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json(
          {
            ...mockGoals[0],
            id: "88888888-8888-4888-8888-888888888899",
            title: createdGoalPayload.title,
          },
          { status: 201 }
        );
      }),
      http.post(`${API_BASE}/goals/:id/transition/`, async ({ request }) => {
        const body = (await request.json()) as { status: string };
        transitionedStatus = body.status;
        return HttpResponse.json({ ...mockGoals[0], status: body.status });
      }),
      http.delete(`${API_BASE}/goals/:id/progress/:logId/`, () => {
        progressDeleted = true;
        return new HttpResponse(null, { status: 204 });
      })
    );

    renderWithProviders(<GoalsWorkspace />);

    expect(
      await screen.findByText(/screen-free wind down 4x\/week/i)
    ).toBeInTheDocument();

    // Create goal via modal
    await user.click(screen.getByRole("button", { name: /new goal/i }));
    await user.type(screen.getByLabelText(/goal title/i), "Daily 15-min walk");
    await user.click(screen.getByRole("button", { name: /create goal/i }));

    await waitFor(() => {
      expect(createdGoalPayload).toMatchObject({ title: "Daily 15-min walk" });
    });

    // Transition goal status from active -> paused
    await user.click(screen.getByRole("button", { name: /^paused$/i }));
    await waitFor(() => {
      expect(transitionedStatus).toBe("paused");
    });

    // Expand progress panel, log progress, and delete existing progress log
    await user.click(
      screen.getByRole("button", { name: /log & view progress/i })
    );
    expect(
      await screen.findByText(/read paperback instead of scrolling/i)
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /add progress/i }));
    await user.click(
      screen.getByRole("button", {
        name: /delete progress entry 88888888-8888-4888-8888-888888888891/i,
      })
    );

    await waitFor(() => {
      expect(progressDeleted).toBe(true);
    });
  });

  it("prevents logging progress on an archived goal", async () => {
    const user = userEvent.setup();
    server.use(
      http.get(`${API_BASE}/goals/`, () =>
        HttpResponse.json(
          paginated([{ ...mockGoals[0], status: "archived" }])
        )
      )
    );

    renderWithProviders(<GoalsWorkspace />);

    await screen.findByText(/screen-free wind down 4x\/week/i);
    await user.click(
      screen.getByRole("button", { name: /log & view progress/i })
    );

    expect(
      await screen.findByText(/this goal is archived/i)
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /add progress/i })
    ).not.toBeInTheDocument();
  });
});
