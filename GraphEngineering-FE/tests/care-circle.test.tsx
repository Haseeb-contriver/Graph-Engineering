import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { CareCircleWorkspace } from "@/components/features/care-circle/CareCircleWorkspace";
import { API_BASE } from "./mocks/handlers";
import { server } from "./mocks/server";
import { renderWithProviders } from "./test-utils";

describe("Care Circle Permissions & Shared Summary", () => {
  it("defaults all 7 invite permissions to false and submits invite payload", async () => {
    const user = userEvent.setup();
    let invitePayload: Record<string, unknown> | null = null;

    server.use(
      http.post(`${API_BASE}/care-circle/invite/`, async ({ request }) => {
        invitePayload = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json(
          {
            id: "99999999-9999-4999-8999-999999999995",
            owner_id: "11111111-1111-4111-8111-111111111111",
            supporter_id: null,
            invited_email: invitePayload.supporter_email,
            relationship_label: invitePayload.relationship_label ?? "",
            status: "pending",
            viewer_role: "owner",
            permissions: {
              allow_mood: false,
              allow_stress: false,
              allow_energy: false,
              allow_sleep: false,
              allow_activities: false,
              allow_goals: false,
              allow_journals: false,
              updated_at: "2026-12-16T12:00:00Z",
            },
            responded_at: null,
            revoked_at: null,
            created_at: "2026-12-16T12:00:00Z",
            updated_at: "2026-12-16T12:00:00Z",
          },
          { status: 201 }
        );
      })
    );

    renderWithProviders(<CareCircleWorkspace />);

    await screen.findByText("sam@example.com");

    await user.type(
      screen.getByLabelText(/supporter email/i),
      "trusted@example.com"
    );
    await user.type(screen.getByLabelText(/relationship label/i), "Partner");
    await user.click(screen.getByRole("button", { name: /send invitation/i }));

    await waitFor(() => {
      expect(invitePayload).not.toBeNull();
    });

    expect(invitePayload).toEqual({
      supporter_email: "trusted@example.com",
      relationship_label: "Partner",
      permissions: {
        allow_mood: false,
        allow_stress: false,
        allow_energy: false,
        allow_sleep: false,
        allow_activities: false,
        allow_goals: false,
        allow_journals: false,
      },
    });
  });

  it("toggles granular permissions and renders permission-enforced shared summary", async () => {
    const user = userEvent.setup();
    let updatedPermissionsPayload: Record<string, boolean> | null = null;

    server.use(
      http.patch(
        `${API_BASE}/care-circle/:id/permissions/`,
        async ({ request }) => {
          updatedPermissionsPayload = (await request.json()) as Record<
            string,
            boolean
          >;
          return HttpResponse.json({
            allow_mood: true,
            allow_stress: false,
            allow_energy: false,
            allow_sleep: true,
            allow_activities: false,
            allow_goals: false,
            allow_journals: false,
            updated_at: "2026-12-16T12:00:00Z",
          });
        }
      )
    );

    renderWithProviders(<CareCircleWorkspace />);

    const sleepToggle = await screen.findByLabelText(
      /sleep logs for sam@example.com/i
    );
    expect(sleepToggle).not.toBeChecked();

    await user.click(sleepToggle);

    await waitFor(() => {
      expect(updatedPermissionsPayload).toEqual({ allow_sleep: true });
    });

    // View shared summary for active supporter membership
    await user.click(
      screen.getByRole("button", { name: /view shared summary/i })
    );

    expect(await screen.findByText("Jordan Rivera")).toBeInTheDocument();
    expect(screen.getByText(/mood 7\/10 \(hopeful\)/i)).toBeInTheDocument();
    expect(screen.getByText("Time Outdoors")).toBeInTheDocument();
    // Goals permission is false -> private message shown
    expect(
      screen.getByText(/personal goals are not shared with this connection/i)
    ).toBeInTheDocument();
  });

  it("supports accepting, declining, and revoking Care Circle memberships", async () => {
    const user = userEvent.setup();
    let acceptedId: string | null = null;
    let declinedId: string | null = null;
    let revokedId: string | null = null;

    server.use(
      http.get(`${API_BASE}/care-circle/`, () =>
        HttpResponse.json({
          count: 3,
          next: null,
          previous: null,
          results: [
            {
              id: "99999999-9999-4999-8999-999999999911",
              owner_id: "11111111-1111-4111-8111-111111111111",
              supporter_id: null,
              invited_email: "owned-pending@example.com",
              relationship_label: "Friend",
              status: "pending",
              viewer_role: "owner",
              permissions: {
                allow_mood: false,
                allow_stress: false,
                allow_energy: false,
                allow_sleep: false,
                allow_activities: false,
                allow_goals: false,
                allow_journals: false,
                updated_at: "2026-12-10T12:00:00Z",
              },
              responded_at: null,
              revoked_at: null,
              created_at: "2026-12-10T11:00:00Z",
              updated_at: "2026-12-10T12:00:00Z",
            },
            {
              id: "99999999-9999-4999-8999-999999999912",
              owner_id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb1",
              supporter_id: "11111111-1111-4111-8111-111111111111",
              invited_email: "alex@example.com",
              relationship_label: "Cousin",
              status: "pending",
              viewer_role: "supporter",
              permissions: {
                allow_mood: true,
                allow_stress: false,
                allow_energy: false,
                allow_sleep: false,
                allow_activities: false,
                allow_goals: false,
                allow_journals: false,
                updated_at: "2026-12-11T12:00:00Z",
              },
              responded_at: null,
              revoked_at: null,
              created_at: "2026-12-11T11:00:00Z",
              updated_at: "2026-12-11T12:00:00Z",
            },
          ],
        })
      ),
      http.post(`${API_BASE}/care-circle/:id/accept/`, ({ params }) => {
        acceptedId = String(params.id);
        return HttpResponse.json({ id: acceptedId, status: "active" });
      }),
      http.post(`${API_BASE}/care-circle/:id/decline/`, ({ params }) => {
        declinedId = String(params.id);
        return HttpResponse.json({ id: declinedId, status: "declined" });
      }),
      http.post(`${API_BASE}/care-circle/:id/revoke/`, ({ params }) => {
        revokedId = String(params.id);
        return HttpResponse.json({ id: revokedId, status: "revoked" });
      })
    );

    renderWithProviders(<CareCircleWorkspace />);

    expect(
      await screen.findByText("owned-pending@example.com")
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /^accept$/i }));
    await waitFor(() => {
      expect(acceptedId).toBe("99999999-9999-4999-8999-999999999912");
    });

    await user.click(screen.getByRole("button", { name: /^decline$/i }));
    await waitFor(() => {
      expect(declinedId).toBe("99999999-9999-4999-8999-999999999912");
    });

    await user.click(screen.getByRole("button", { name: /revoke access/i }));
    await waitFor(() => {
      expect(revokedId).toBe("99999999-9999-4999-8999-999999999911");
    });
  });
});
