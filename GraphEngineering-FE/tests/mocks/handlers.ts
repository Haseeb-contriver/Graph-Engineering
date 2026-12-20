import { http, HttpResponse } from "msw";
import {
  mockActivities,
  mockActivityLogs,
  mockCareCircleMemberships,
  mockGoalProgressLogs,
  mockGoals,
  mockNotifications,
  mockObservations,
  mockOnboardingState,
  mockProfile,
  mockRoutine,
  mockSharedSummary,
  mockStressors,
  mockUser,
} from "./fixtures";

export const API_BASE = "http://localhost:8000/api/v1";

export function paginated<T>(results: T[]) {
  return {
    count: results.length,
    next: null,
    previous: null,
    results,
  };
}

export const defaultHandlers = [
  http.get(`${API_BASE}/health/`, () =>
    HttpResponse.json({ status: "ok", database: "connected" })
  ),

  http.post(`${API_BASE}/auth/login/`, async () =>
    HttpResponse.json({
      access: "access-token-initial",
      refresh: "refresh-token-initial",
      user: mockUser,
    })
  ),

  http.post(`${API_BASE}/auth/register/`, async () =>
    HttpResponse.json(
      {
        user: mockUser,
        access: "access-token-registered",
        refresh: "refresh-token-registered",
      },
      { status: 201 }
    )
  ),

  http.post(`${API_BASE}/auth/refresh/`, async () =>
    HttpResponse.json({
      access: "access-token-refreshed",
      refresh: "refresh-token-rotated",
    })
  ),

  http.post(`${API_BASE}/auth/logout/`, () =>
    HttpResponse.json({ detail: "Successfully logged out." })
  ),

  http.get(`${API_BASE}/auth/me/`, () => HttpResponse.json(mockUser)),

  http.patch(`${API_BASE}/auth/me/`, async ({ request }) => {
    const body = (await request.json()) as Partial<typeof mockUser>;
    return HttpResponse.json({ ...mockUser, ...body });
  }),

  http.delete(`${API_BASE}/auth/account/`, () =>
    new HttpResponse(null, { status: 204 })
  ),

  http.get(`${API_BASE}/profile/`, () => HttpResponse.json(mockProfile)),

  http.patch(`${API_BASE}/profile/`, async ({ request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    return HttpResponse.json({ ...mockProfile, ...body });
  }),

  http.get(`${API_BASE}/profile/routine/`, () => HttpResponse.json(mockRoutine)),

  http.patch(`${API_BASE}/profile/routine/`, async ({ request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    return HttpResponse.json({ ...mockRoutine, ...body });
  }),

  http.get(`${API_BASE}/profile/stressors/`, () =>
    HttpResponse.json(paginated(mockStressors))
  ),

  http.post(`${API_BASE}/profile/stressors/`, async ({ request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    return HttpResponse.json(
      {
        id: "33333333-3333-4333-8333-333333333399",
        created_at: "2026-12-16T00:00:00Z",
        updated_at: "2026-12-16T00:00:00Z",
        notes: "",
        is_active: true,
        ...body,
      },
      { status: 201 }
    );
  }),

  http.patch(`${API_BASE}/profile/stressors/:id/`, async ({ params, request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    const existing =
      mockStressors.find((item) => item.id === params.id) ?? mockStressors[0];
    return HttpResponse.json({ ...existing, ...body });
  }),

  http.delete(`${API_BASE}/profile/stressors/:id/`, () =>
    new HttpResponse(null, { status: 204 })
  ),

  http.get(`${API_BASE}/onboarding/`, () =>
    HttpResponse.json(mockOnboardingState)
  ),

  http.post(`${API_BASE}/onboarding/`, async ({ request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    const complete = body.complete !== false;
    return HttpResponse.json({
      onboarding_completed: complete,
      onboarding_completed_at: complete ? "2026-12-16T10:00:00Z" : null,
      profile: {
        ...mockProfile,
        display_name:
          (body.display_name as string) ?? mockProfile.display_name,
        timezone: (body.timezone as string) ?? mockProfile.timezone,
        wellness_focus:
          (body.wellness_focus as string) ?? mockProfile.wellness_focus,
        onboarding_completed: complete,
        onboarding_completed_at: complete ? "2026-12-16T10:00:00Z" : null,
      },
    });
  }),

  http.get(`${API_BASE}/observations/`, () =>
    HttpResponse.json(paginated(mockObservations))
  ),

  http.post(`${API_BASE}/observations/`, async ({ request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    return HttpResponse.json(
      {
        id: "66666666-6666-4666-8666-666666666690",
        observed_date: body.observed_date,
        journal_text: body.journal_text ?? "",
        fatigue_level: body.fatigue_level ?? null,
        notes: body.notes ?? "",
        mood_record: body.mood_record ?? null,
        stress_record: body.stress_record ?? null,
        energy_record: body.energy_record ?? null,
        sleep_record: body.sleep_record ?? null,
        created_at: "2026-12-16T12:00:00Z",
        updated_at: "2026-12-16T12:00:00Z",
      },
      { status: 201 }
    );
  }),

  http.patch(`${API_BASE}/observations/:id/`, async ({ params, request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    const existing =
      mockObservations.find((item) => item.id === params.id) ??
      mockObservations[0];
    return HttpResponse.json({ ...existing, ...body });
  }),

  http.delete(`${API_BASE}/observations/:id/`, () =>
    new HttpResponse(null, { status: 204 })
  ),

  http.get(`${API_BASE}/activities/`, () =>
    HttpResponse.json(paginated(mockActivities))
  ),

  http.post(`${API_BASE}/activities/`, async ({ request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    return HttpResponse.json(
      {
        id: "55555555-5555-4555-8555-555555555599",
        is_system_default: false,
        description: "",
        default_duration_minutes: null,
        created_at: "2026-12-16T12:00:00Z",
        updated_at: "2026-12-16T12:00:00Z",
        ...body,
      },
      { status: 201 }
    );
  }),

  http.get(`${API_BASE}/activities/logs/`, () =>
    HttpResponse.json(paginated(mockActivityLogs))
  ),

  http.post(`${API_BASE}/activities/logs/`, async ({ request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    return HttpResponse.json(
      {
        id: "77777777-7777-4777-8777-777777777799",
        activity_name: "Morning Walk",
        activity_category: "movement",
        created_at: "2026-12-16T12:00:00Z",
        updated_at: "2026-12-16T12:00:00Z",
        notes: "",
        observation: null,
        ...body,
      },
      { status: 201 }
    );
  }),

  http.delete(`${API_BASE}/activities/logs/:id/`, () =>
    new HttpResponse(null, { status: 204 })
  ),

  http.get(`${API_BASE}/goals/`, () => HttpResponse.json(paginated(mockGoals))),

  http.post(`${API_BASE}/goals/`, async ({ request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    return HttpResponse.json(
      {
        id: "88888888-8888-4888-8888-888888888899",
        description: "",
        status: "active",
        current_value: "0.00",
        target_value: null,
        unit: "",
        target_date: null,
        completed_at: null,
        created_at: "2026-12-16T12:00:00Z",
        updated_at: "2026-12-16T12:00:00Z",
        ...body,
      },
      { status: 201 }
    );
  }),

  http.patch(`${API_BASE}/goals/:id/`, async ({ params, request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    const existing = mockGoals.find((g) => g.id === params.id) ?? mockGoals[0];
    return HttpResponse.json({ ...existing, ...body });
  }),

  http.delete(`${API_BASE}/goals/:id/`, () =>
    new HttpResponse(null, { status: 204 })
  ),

  http.post(`${API_BASE}/goals/:id/transition/`, async ({ params, request }) => {
    const body = (await request.json()) as { status: string };
    const existing = mockGoals.find((g) => g.id === params.id) ?? mockGoals[0];
    return HttpResponse.json({ ...existing, status: body.status });
  }),

  http.get(`${API_BASE}/goals/:id/progress/`, () =>
    HttpResponse.json(mockGoalProgressLogs)
  ),

  http.post(`${API_BASE}/goals/:id/progress/`, async ({ params, request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    return HttpResponse.json(
      {
        id: "88888888-8888-4888-8888-888888888895",
        goal: params.id,
        notes: "",
        created_at: "2026-12-16T12:00:00Z",
        updated_at: "2026-12-16T12:00:00Z",
        ...body,
      },
      { status: 201 }
    );
  }),

  http.delete(`${API_BASE}/goals/:id/progress/:logId/`, () =>
    new HttpResponse(null, { status: 204 })
  ),

  http.get(`${API_BASE}/care-circle/`, () =>
    HttpResponse.json(paginated(mockCareCircleMemberships))
  ),

  http.post(`${API_BASE}/care-circle/invite/`, async ({ request }) => {
    const body = (await request.json()) as {
      supporter_email: string;
      relationship_label?: string;
      permissions?: Record<string, boolean>;
    };
    return HttpResponse.json(
      {
        id: "99999999-9999-4999-8999-999999999995",
        owner_id: mockUser.id,
        supporter_id: null,
        invited_email: body.supporter_email,
        relationship_label: body.relationship_label ?? "",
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
          ...(body.permissions ?? {}),
          updated_at: "2026-12-16T12:00:00Z",
        },
        responded_at: null,
        revoked_at: null,
        created_at: "2026-12-16T12:00:00Z",
        updated_at: "2026-12-16T12:00:00Z",
      },
      { status: 201 }
    );
  }),

  http.post(`${API_BASE}/care-circle/:id/accept/`, ({ params }) => {
    const existing =
      mockCareCircleMemberships.find((m) => m.id === params.id) ??
      mockCareCircleMemberships[1];
    return HttpResponse.json({ ...existing, status: "active" });
  }),

  http.post(`${API_BASE}/care-circle/:id/decline/`, ({ params }) => {
    const existing =
      mockCareCircleMemberships.find((m) => m.id === params.id) ??
      mockCareCircleMemberships[1];
    return HttpResponse.json({ ...existing, status: "declined" });
  }),

  http.patch(
    `${API_BASE}/care-circle/:id/permissions/`,
    async ({ params, request }) => {
      const body = (await request.json()) as Record<string, boolean>;
      const existing =
        mockCareCircleMemberships.find((m) => m.id === params.id) ??
        mockCareCircleMemberships[0];
      return HttpResponse.json({
        ...existing.permissions,
        ...body,
        updated_at: "2026-12-16T12:00:00Z",
      });
    }
  ),

  http.post(`${API_BASE}/care-circle/:id/revoke/`, ({ params }) => {
    const existing =
      mockCareCircleMemberships.find((m) => m.id === params.id) ??
      mockCareCircleMemberships[0];
    return HttpResponse.json({ ...existing, status: "revoked" });
  }),

  http.get(`${API_BASE}/care-circle/:id/shared-summary/`, () =>
    HttpResponse.json(mockSharedSummary)
  ),

  http.get(`${API_BASE}/notifications/`, () =>
    HttpResponse.json(paginated(mockNotifications))
  ),

  http.get(`${API_BASE}/notifications/unread-count/`, () =>
    HttpResponse.json({
      unread_count: mockNotifications.filter((n) => !n.is_read).length,
    })
  ),

  http.post(`${API_BASE}/notifications/:id/mark-read/`, ({ params }) => {
    const existing =
      mockNotifications.find((n) => n.id === params.id) ??
      mockNotifications[0];
    return HttpResponse.json({
      ...existing,
      is_read: true,
      read_at: "2026-12-16T12:00:00Z",
    });
  }),

  http.patch(`${API_BASE}/notifications/:id/`, async ({ params, request }) => {
    const body = (await request.json()) as { is_read: boolean };
    const existing =
      mockNotifications.find((n) => n.id === params.id) ??
      mockNotifications[0];
    return HttpResponse.json({
      ...existing,
      is_read: body.is_read,
      read_at: body.is_read ? "2026-12-16T12:00:00Z" : null,
    });
  }),

  http.post(`${API_BASE}/notifications/mark-all-read/`, () =>
    HttpResponse.json({ marked_read_count: 1 })
  ),
];
