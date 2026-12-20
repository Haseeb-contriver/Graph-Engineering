import type {
  Activity,
  ActivityLog,
  CareCircleMembership,
  DailyRoutine,
  Goal,
  GoalProgressLog,
  Notification,
  Observation,
  OnboardingState,
  SharedSummaryResponse,
  User,
  UserStressor,
  WellnessProfile,
} from "@/types";

export const mockUser: User = {
  id: "11111111-1111-4111-8111-111111111111",
  email: "alex@example.com",
  full_name: "Alex Rivera",
  date_joined: "2026-12-01T10:00:00Z",
};

export const mockRoutine: DailyRoutine = {
  id: "22222222-2222-4222-8222-222222222222",
  wake_time: "07:00:00",
  sleep_time: "23:00:00",
  target_sleep_hours: "7.50",
  work_schedule: "Mon-Fri 9am-5pm",
  morning_routine: "Hydration and short walk",
  evening_routine: "Reading before bed",
  notes: "",
  created_at: "2026-12-01T10:00:00Z",
  updated_at: "2026-12-01T10:00:00Z",
};

export const mockStressors: UserStressor[] = [
  {
    id: "33333333-3333-4333-8333-333333333331",
    name: "Project Deadlines",
    category: "work",
    severity: 4,
    notes: "End of sprint pressure",
    is_active: true,
    created_at: "2026-12-01T10:00:00Z",
    updated_at: "2026-12-01T10:00:00Z",
  },
];

export const mockProfile: WellnessProfile = {
  id: "44444444-4444-4444-8444-444444444444",
  display_name: "Alex",
  timezone: "UTC",
  wellness_focus: "Consistent sleep and stress recovery",
  preferred_check_in_time: "20:30:00",
  support_preferences: {},
  notifications_enabled: true,
  onboarding_completed: false,
  onboarding_completed_at: null,
  daily_routine: mockRoutine,
  stressors: mockStressors,
  created_at: "2026-12-01T10:00:00Z",
  updated_at: "2026-12-01T10:00:00Z",
};

export const mockOnboardingState: OnboardingState = {
  onboarding_completed: false,
  onboarding_completed_at: null,
  profile: mockProfile,
};

export const mockActivities: Activity[] = [
  {
    id: "55555555-5555-4555-8555-555555555551",
    name: "Morning Walk",
    category: "movement",
    description: "Gentle outdoor walk",
    is_system_default: true,
    default_duration_minutes: 20,
    created_at: "2026-12-01T08:00:00Z",
    updated_at: "2026-12-01T08:00:00Z",
  },
  {
    id: "55555555-5555-4555-8555-555555555552",
    name: "Deep Breathing",
    category: "mindfulness",
    description: "Slow paced breathing exercise",
    is_system_default: true,
    default_duration_minutes: 10,
    created_at: "2026-12-01T08:00:00Z",
    updated_at: "2026-12-01T08:00:00Z",
  },
];

export const mockObservations: Observation[] = [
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
    stress_record: {
      id: "66666666-6666-4666-8666-666666666612",
      rating: 4,
      triggers: "Afternoon meeting",
      notes: "",
      created_at: "2026-12-15T20:00:00Z",
      updated_at: "2026-12-15T20:00:00Z",
    },
    energy_record: {
      id: "66666666-6666-4666-8666-666666666613",
      rating: 7,
      notes: "",
      created_at: "2026-12-15T20:00:00Z",
      updated_at: "2026-12-15T20:00:00Z",
    },
    sleep_record: {
      id: "66666666-6666-4666-8666-666666666614",
      duration_hours: "7.50",
      quality_rating: 8,
      bedtime: "23:00:00",
      wake_time: "06:30:00",
      notes: "",
      created_at: "2026-12-15T20:00:00Z",
      updated_at: "2026-12-15T20:00:00Z",
    },
    created_at: "2026-12-15T20:00:00Z",
    updated_at: "2026-12-15T20:00:00Z",
  },
  {
    id: "66666666-6666-4666-8666-666666666662",
    observed_date: "2026-12-14",
    journal_text: "",
    fatigue_level: 5,
    notes: "",
    mood_record: {
      id: "66666666-6666-4666-8666-666666666621",
      rating: 6,
      label: "Steady",
      notes: "",
      created_at: "2026-12-14T20:00:00Z",
      updated_at: "2026-12-14T20:00:00Z",
    },
    stress_record: {
      id: "66666666-6666-4666-8666-666666666622",
      rating: 6,
      triggers: "Heavy inbox",
      notes: "",
      created_at: "2026-12-14T20:00:00Z",
      updated_at: "2026-12-14T20:00:00Z",
    },
    energy_record: {
      id: "66666666-6666-4666-8666-666666666623",
      rating: 5,
      notes: "",
      created_at: "2026-12-14T20:00:00Z",
      updated_at: "2026-12-14T20:00:00Z",
    },
    sleep_record: {
      id: "66666666-6666-4666-8666-666666666624",
      duration_hours: "6.50",
      quality_rating: 6,
      bedtime: "23:45:00",
      wake_time: "06:15:00",
      notes: "",
      created_at: "2026-12-14T20:00:00Z",
      updated_at: "2026-12-14T20:00:00Z",
    },
    created_at: "2026-12-14T20:00:00Z",
    updated_at: "2026-12-14T20:00:00Z",
  },
];

export const mockActivityLogs: ActivityLog[] = [
  {
    id: "77777777-7777-4777-8777-777777777771",
    activity: mockActivities[0].id,
    activity_name: "Morning Walk",
    activity_category: "movement",
    observation: mockObservations[0].id,
    performed_date: "2026-12-15",
    duration_minutes: 25,
    intensity: "low",
    notes: "Sunny morning around the park",
    created_at: "2026-12-15T08:30:00Z",
    updated_at: "2026-12-15T08:30:00Z",
  },
];

export const mockGoals: Goal[] = [
  {
    id: "88888888-8888-4888-8888-888888888881",
    title: "Screen-free wind down 4x/week",
    description: "Step away from screens 30 minutes before bed",
    category: "sleep",
    status: "active",
    target_value: "4.00",
    current_value: "2.00",
    unit: "nights",
    start_date: "2026-12-10",
    target_date: "2026-12-31",
    completed_at: null,
    created_at: "2026-12-10T10:00:00Z",
    updated_at: "2026-12-14T10:00:00Z",
  },
];

export const mockGoalProgressLogs: GoalProgressLog[] = [
  {
    id: "88888888-8888-4888-8888-888888888891",
    goal: mockGoals[0].id,
    logged_date: "2026-12-14",
    value: "2.00",
    notes: "Read paperback instead of scrolling",
    created_at: "2026-12-14T22:00:00Z",
    updated_at: "2026-12-14T22:00:00Z",
  },
];

export const mockCareCircleMemberships: CareCircleMembership[] = [
  {
    id: "99999999-9999-4999-8999-999999999991",
    owner_id: mockUser.id,
    supporter_id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1",
    invited_email: "sam@example.com",
    relationship_label: "Trusted Friend",
    status: "active",
    viewer_role: "owner",
    permissions: {
      allow_mood: true,
      allow_stress: false,
      allow_energy: false,
      allow_sleep: false,
      allow_activities: false,
      allow_goals: false,
      allow_journals: false,
      updated_at: "2026-12-10T12:00:00Z",
    },
    responded_at: "2026-12-10T12:00:00Z",
    revoked_at: null,
    created_at: "2026-12-10T11:00:00Z",
    updated_at: "2026-12-10T12:00:00Z",
  },
  {
    id: "99999999-9999-4999-8999-999999999992",
    owner_id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb2",
    supporter_id: mockUser.id,
    invited_email: mockUser.email,
    relationship_label: "Sibling",
    status: "active",
    viewer_role: "supporter",
    permissions: {
      allow_mood: true,
      allow_stress: false,
      allow_energy: false,
      allow_sleep: false,
      allow_activities: true,
      allow_goals: false,
      allow_journals: false,
      updated_at: "2026-12-11T12:00:00Z",
    },
    responded_at: "2026-12-11T12:00:00Z",
    revoked_at: null,
    created_at: "2026-12-11T11:00:00Z",
    updated_at: "2026-12-11T12:00:00Z",
  },
];

export const mockSharedSummary: SharedSummaryResponse = {
  membership_id: mockCareCircleMemberships[1].id,
  status: "active",
  owner_display_name: "Jordan Rivera",
  relationship_label: "Sibling",
  permissions: { ...mockCareCircleMemberships[1].permissions },
  observations: [
    {
      id: "66666666-6666-4666-8666-666666666699",
      observed_date: "2026-12-15",
      mood_record: { rating: 7, label: "Hopeful" },
    },
  ],
  activities: [
    {
      id: "77777777-7777-4777-8777-777777777799",
      activity_name: "Time Outdoors",
      activity_category: "outdoors",
      performed_date: "2026-12-15",
      duration_minutes: 30,
      intensity: "low",
    },
  ],
  goals: null,
};

export const mockNotifications: Notification[] = [
  {
    id: "cccccccc-cccc-4ccc-8ccc-ccccccccccc1",
    notification_type: "care_circle_invite",
    title: "Care Circle invitation received",
    message: "You have been invited to join a personal Care Circle.",
    related_object_type: "care_circle_membership",
    related_object_id: mockCareCircleMemberships[1].id,
    is_read: false,
    read_at: null,
    created_at: "2026-12-15T14:00:00Z",
    updated_at: "2026-12-15T14:00:00Z",
  },
];
