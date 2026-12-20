import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { InsightsWorkspace } from "@/components/features/insights/InsightsWorkspace";
import { API_BASE, paginated } from "./mocks/handlers";
import { server } from "./mocks/server";
import { renderWithProviders } from "./test-utils";

describe("Insights Charts & Honest Empty States", () => {
  it("renders honest empty states and zero fabricated numbers when backend has no records", async () => {
    server.use(
      http.get(`${API_BASE}/observations/`, () =>
        HttpResponse.json(paginated([]))
      ),
      http.get(`${API_BASE}/activities/logs/`, () =>
        HttpResponse.json(paginated([]))
      )
    );

    renderWithProviders(<InsightsWorkspace />);

    expect(
      await screen.findByText(/no wellness data recorded in this date range/i)
    ).toBeInTheDocument();
    expect(
      screen.queryByTestId("wellness-trends-chart")
    ).not.toBeInTheDocument();
    expect(screen.getAllByText("—").length).toBeGreaterThanOrEqual(4);
  });

  it("renders real observation summaries and charts strictly from backend data", async () => {
    renderWithProviders(<InsightsWorkspace />);

    // Based on mockObservations (mood: 8 & 6 -> avg 7; stress: 4 & 6 -> avg 5; energy: 7 & 5 -> avg 6; sleep: 7.5 & 6.5 -> avg 7)
    expect(await screen.findByText("7/10")).toBeInTheDocument();
    expect(screen.getByText("5/10")).toBeInTheDocument();
    expect(screen.getByText("6/10")).toBeInTheDocument();
    expect(screen.getByText("7h")).toBeInTheDocument();
    expect(screen.getByText("25 min")).toBeInTheDocument();

    expect(screen.getByTestId("wellness-trends-chart")).toBeInTheDocument();
    expect(screen.getByTestId("sleep-trends-chart")).toBeInTheDocument();
    expect(screen.getByTestId("activity-breakdown-chart")).toBeInTheDocument();
  });

  it("validates invalid date ranges before querying", async () => {
    const user = userEvent.setup();
    renderWithProviders(<InsightsWorkspace />);

    await screen.findByTestId("wellness-trends-chart");

    const startInput = screen.getByLabelText(/start date/i);
    const endInput = screen.getByLabelText(/end date/i);
    await user.clear(startInput);
    await user.type(startInput, "2026-12-20");
    await user.clear(endInput);
    await user.type(endInput, "2026-12-10");

    expect(
      await screen.findByText(/start date cannot be later than end date/i)
    ).toBeInTheDocument();
  });
});
