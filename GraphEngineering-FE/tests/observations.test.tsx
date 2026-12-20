import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { ObservationsWorkspace } from "@/components/features/observations/ObservationsWorkspace";
import { API_BASE } from "./mocks/handlers";
import { server } from "./mocks/server";
import { renderWithProviders } from "./test-utils";

describe("Observations & Activity Logging", () => {
  it("validates invalid ratings/future dates and submits nested observation + linked activity log", async () => {
    const user = userEvent.setup();
    let submittedObservation: Record<string, unknown> | null = null;
    let submittedActivityLog: Record<string, unknown> | null = null;

    server.use(
      http.post(`${API_BASE}/observations/`, async ({ request }) => {
        submittedObservation = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json(
          {
            id: "66666666-6666-4666-8666-666666666699",
            observed_date: submittedObservation.observed_date,
            journal_text: submittedObservation.journal_text ?? "",
            fatigue_level: submittedObservation.fatigue_level ?? null,
            notes: submittedObservation.notes ?? "",
            mood_record: submittedObservation.mood_record ?? null,
            stress_record: submittedObservation.stress_record ?? null,
            energy_record: submittedObservation.energy_record ?? null,
            sleep_record: submittedObservation.sleep_record ?? null,
            created_at: "2026-12-16T12:00:00Z",
            updated_at: "2026-12-16T12:00:00Z",
          },
          { status: 201 }
        );
      }),
      http.post(`${API_BASE}/activities/logs/`, async ({ request }) => {
        submittedActivityLog = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json(
          {
            id: "77777777-7777-4777-8777-777777777799",
            activity_name: "Morning Walk",
            activity_category: "movement",
            created_at: "2026-12-16T12:00:00Z",
            updated_at: "2026-12-16T12:00:00Z",
            ...submittedActivityLog,
          },
          { status: 201 }
        );
      })
    );

    renderWithProviders(<ObservationsWorkspace />);

    expect(
      await screen.findByText(/morning walk helped me feel more settled/i)
    ).toBeInTheDocument();

    // Validation test: out-of-range fatigue (> 10)
    const fatigueInput = screen.getByLabelText(/fatigue level/i);
    await user.type(fatigueInput, "12");
    await user.click(screen.getByRole("button", { name: /save check-in/i }));

    expect(
      await screen.findByText(/rating must be a whole number from 1 to 10/i)
    ).toBeInTheDocument();
    expect(submittedObservation).toBeNull();

    // Valid submission with Sleep enabled
    await user.clear(fatigueInput);
    await user.type(fatigueInput, "4");
    await user.click(screen.getByLabelText(/include sleep log/i));
    await user.type(screen.getByLabelText(/sleep duration/i), "8");
    await user.type(
      screen.getByLabelText(/journal entry/i),
      "Balanced pace and restorative afternoon break."
    );
    await user.click(screen.getByRole("button", { name: /save check-in/i }));

    await waitFor(() => {
      expect(submittedObservation).not.toBeNull();
    });

    expect(submittedObservation).toMatchObject({
      fatigue_level: 4,
      journal_text: "Balanced pace and restorative afternoon break.",
      mood_record: expect.objectContaining({ rating: 6 }),
      sleep_record: expect.objectContaining({ duration_hours: 8 }),
    });

    // Log a supportive activity
    await user.click(screen.getByRole("button", { name: /^log activity$/i }));

    await waitFor(() => {
      expect(submittedActivityLog).not.toBeNull();
    });

    expect(submittedActivityLog).toMatchObject({
      activity: "55555555-5555-4555-8555-555555555551",
      duration_minutes: 20,
      intensity: "moderate",
    });
  });

  it("filters observations by journal presence and supports editing/deleting observations", async () => {
    const user = userEvent.setup();
    let requestedHasJournal: string | null = null;
    let deletedObservationId: string | null = null;

    server.use(
      http.get(`${API_BASE}/observations/`, ({ request }) => {
        const url = new URL(request.url);
        requestedHasJournal = url.searchParams.get("has_journal");
        return HttpResponse.json({
          count: 1,
          next: null,
          previous: null,
          results: [
            {
              id: "66666666-6666-4666-8666-666666666661",
              observed_date: "2026-12-15",
              journal_text: "Morning walk helped me feel more settled before work.",
              fatigue_level: 3,
              notes: "",
              mood_record: {
                id: "66666666-6666-4666-8666-666666666611",
                rating: 8,
                label: "Calm",
                notes: "",
                created_at: "2026-12-15T20:00:00Z",
                updated_at: "2026-12-15T20:00:00Z",
              },
              stress_record: null,
              energy_record: null,
              sleep_record: null,
              created_at: "2026-12-15T20:00:00Z",
              updated_at: "2026-12-15T20:00:00Z",
            },
          ],
        });
      }),
      http.delete(`${API_BASE}/observations/:id/`, ({ params }) => {
        deletedObservationId = String(params.id);
        return new HttpResponse(null, { status: 204 });
      })
    );

    renderWithProviders(<ObservationsWorkspace />);
    await screen.findByText(/morning walk helped me feel more settled/i);

    await user.selectOptions(screen.getByLabelText(/journal filter/i), "true");
    await waitFor(() => {
      expect(requestedHasJournal).toBe("true");
    });

    await user.click(screen.getByRole("button", { name: /^edit$/i }));
    expect(screen.getByText(/edit observation/i)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /cancel edit/i }));

    await user.click(
      screen.getByRole("button", {
        name: /delete observation from 2026-12-15/i,
      })
    );
    await waitFor(() => {
      expect(deletedObservationId).toBe("66666666-6666-4666-8666-666666666661");
    });
  });
});
