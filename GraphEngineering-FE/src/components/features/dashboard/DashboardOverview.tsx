"use client";

import {
  Activity,
  ArrowRight,
  Bell,
  BookHeart,
  Compass,
  LineChart,
  Moon,
  Smile,
  Sparkles,
  Target,
  Users,
  Zap,
} from "lucide-react";
import Link from "next/link";
import { AppShell } from "@/components/layout";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  Spinner,
} from "@/components/ui";
import { useActivityLogs } from "@/hooks/useActivities";
import { useAuth } from "@/hooks/useAuth";
import { useGoals } from "@/hooks/useGoals";
import {
  useNotifications,
  useUnreadNotificationCount,
} from "@/hooks/useNotifications";
import { useObservations } from "@/hooks/useObservations";
import { useProfile } from "@/hooks/useProfile";
import { getErrorMessage } from "@/lib/api";
import {
  formatCategoryLabel,
  formatDisplayDate,
  formatDisplayDateTime,
  formatNumber,
  toNumeric,
} from "@/lib/utils";

export function DashboardOverview() {
  const { user } = useAuth();
  const profileQuery = useProfile();
  const observationsQuery = useObservations({ page_size: 5 });
  const logsQuery = useActivityLogs({ page_size: 5 });
  const goalsQuery = useGoals({ status: "active", page_size: 5 });
  const notificationsQuery = useNotifications({ page_size: 4 });
  const unreadCountQuery = useUnreadNotificationCount();

  const isLoading =
    profileQuery.isLoading ||
    observationsQuery.isLoading ||
    logsQuery.isLoading ||
    goalsQuery.isLoading;

  const observations = observationsQuery.data?.results ?? [];
  const latestObservation = observations[0] ?? null;
  const recentLogs = logsQuery.data?.results ?? [];
  const activeGoals = goalsQuery.data?.results ?? [];
  const notifications = notificationsQuery.data?.results ?? [];
  const unreadCount = unreadCountQuery.data?.unread_count ?? 0;

  const displayName =
    profileQuery.data?.display_name || user?.full_name || "there";

  return (
    <AppShell
      title={`Welcome back, ${displayName}`}
      subtitle="Your personal wellness overview grounded strictly in your recorded data"
      actions={
        <Link href="/observations">
          <Button size="sm">Log Check-in</Button>
        </Link>
      }
    >
      {isLoading ? (
        <Spinner label="Loading your wellness overview..." />
      ) : (
        <div className="space-y-6">
          {observationsQuery.isError ? (
            <Alert variant="error">
              {getErrorMessage(observationsQuery.error)}
            </Alert>
          ) : null}

          {profileQuery.data && !profileQuery.data.onboarding_completed ? (
            <Alert variant="info" title="Finish setting up your baseline">
              <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
                <p>
                  Complete your wellness profile, daily sleep routine, and
                  baseline stressors to tailor your experience.
                </p>
                <Link href="/onboarding">
                  <Button size="sm" variant="secondary">
                    <Compass className="h-4 w-4" aria-hidden="true" />
                    Continue Onboarding
                  </Button>
                </Link>
              </div>
            </Alert>
          ) : null}

          {/* Latest Observation Metric Summary */}
          <section aria-label="Latest check-in summary">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-[#4d625b]">
                Latest Check-In Snapshot
              </h2>
              <span className="text-xs text-[#5a6d66]">
                {latestObservation
                  ? `Recorded ${formatDisplayDate(latestObservation.observed_date)}`
                  : "No check-ins yet"}
              </span>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Card>
                <CardContent className="flex items-center justify-between pt-4">
                  <div>
                    <p className="text-xs font-medium text-[#5a6d66]">Mood</p>
                    <p className="mt-1 text-2xl font-semibold text-[#14221e]">
                      {latestObservation?.mood_record
                        ? `${latestObservation.mood_record.rating}/10`
                        : "—"}
                    </p>
                    <p className="mt-0.5 text-xs text-[#5a6d66]">
                      {latestObservation?.mood_record?.label || "No mood label"}
                    </p>
                  </div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#e8f2ef] text-[#1f6f62]">
                    <Smile className="h-5 w-5" aria-hidden="true" />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="flex items-center justify-between pt-4">
                  <div>
                    <p className="text-xs font-medium text-[#5a6d66]">Stress</p>
                    <p className="mt-1 text-2xl font-semibold text-[#14221e]">
                      {latestObservation?.stress_record
                        ? `${latestObservation.stress_record.rating}/10`
                        : "—"}
                    </p>
                    <p className="mt-0.5 truncate max-w-[160px] text-xs text-[#5a6d66]">
                      {latestObservation?.stress_record?.triggers ||
                        "No triggers noted"}
                    </p>
                  </div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
                    <Sparkles className="h-5 w-5" aria-hidden="true" />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="flex items-center justify-between pt-4">
                  <div>
                    <p className="text-xs font-medium text-[#5a6d66]">
                      Energy &amp; Fatigue
                    </p>
                    <p className="mt-1 text-2xl font-semibold text-[#14221e]">
                      {latestObservation?.energy_record
                        ? `${latestObservation.energy_record.rating}/10`
                        : "—"}
                    </p>
                    <p className="mt-0.5 text-xs text-[#5a6d66]">
                      {latestObservation?.fatigue_level
                        ? `Fatigue ${latestObservation.fatigue_level}/10`
                        : "No fatigue logged"}
                    </p>
                  </div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
                    <Zap className="h-5 w-5" aria-hidden="true" />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="flex items-center justify-between pt-4">
                  <div>
                    <p className="text-xs font-medium text-[#5a6d66]">Sleep</p>
                    <p className="mt-1 text-2xl font-semibold text-[#14221e]">
                      {latestObservation?.sleep_record
                        ? `${formatNumber(latestObservation.sleep_record.duration_hours)}h`
                        : "—"}
                    </p>
                    <p className="mt-0.5 text-xs text-[#5a6d66]">
                      {latestObservation?.sleep_record?.quality_rating
                        ? `Quality ${latestObservation.sleep_record.quality_rating}/10`
                        : "No quality rating"}
                    </p>
                  </div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700">
                    <Moon className="h-5 w-5" aria-hidden="true" />
                  </div>
                </CardContent>
              </Card>
            </div>
          </section>

          {/* Main Dashboard Grid */}
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Recent Observations */}
            <Card>
              <CardHeader className="flex-row items-center justify-between">
                <div>
                  <CardTitle>Recent Observations</CardTitle>
                  <CardDescription>
                    Your latest wellness check-ins and reflections
                  </CardDescription>
                </div>
                <Link
                  href="/observations"
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#1f6f62] hover:underline"
                >
                  View all <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </CardHeader>
              <CardContent>
                {observations.length === 0 ? (
                  <EmptyState
                    icon={BookHeart}
                    title="No observations logged yet"
                    description="Create your first daily check-in to record mood, stress, energy, sleep, or journal reflections."
                    action={
                      <Link href="/observations">
                        <Button size="sm">Create Check-In</Button>
                      </Link>
                    }
                  />
                ) : (
                  <ul className="divide-y divide-[#edf2ef]">
                    {observations.map((obs) => (
                      <li key={obs.id} className="py-3 first:pt-0 last:pb-0">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-[#14221e]">
                            {formatDisplayDate(obs.observed_date)}
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {obs.mood_record ? (
                              <Badge variant="teal">
                                Mood {obs.mood_record.rating}/10
                              </Badge>
                            ) : null}
                            {obs.stress_record ? (
                              <Badge variant="amber">
                                Stress {obs.stress_record.rating}/10
                              </Badge>
                            ) : null}
                            {obs.sleep_record ? (
                              <Badge variant="slate">
                                Sleep {formatNumber(obs.sleep_record.duration_hours)}h
                              </Badge>
                            ) : null}
                          </div>
                        </div>
                        {obs.journal_text ? (
                          <p className="mt-1.5 line-clamp-2 text-xs text-[#4e615b]">
                            {obs.journal_text}
                          </p>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>

            {/* Active Goals */}
            <Card>
              <CardHeader className="flex-row items-center justify-between">
                <div>
                  <CardTitle>Active Goals &amp; Progress</CardTitle>
                  <CardDescription>
                    Personal wellness targets currently in progress
                  </CardDescription>
                </div>
                <Link
                  href="/goals"
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#1f6f62] hover:underline"
                >
                  Manage goals <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </CardHeader>
              <CardContent>
                {activeGoals.length === 0 ? (
                  <EmptyState
                    icon={Target}
                    title="No active goals yet"
                    description="Set a realistic personal wellness goal and log steady progress."
                    action={
                      <Link href="/goals">
                        <Button size="sm">Create Goal</Button>
                      </Link>
                    }
                  />
                ) : (
                  <ul className="space-y-4">
                    {activeGoals.map((goal) => {
                      const current = toNumeric(goal.current_value) ?? 0;
                      const target = toNumeric(goal.target_value);
                      const percent =
                        target && target > 0
                          ? Math.min(100, Math.round((current / target) * 100))
                          : null;
                      return (
                        <li
                          key={goal.id}
                          className="rounded-lg border border-[#edf2ef] bg-[#fafcfb] p-3"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-sm font-medium text-[#14221e]">
                              {goal.title}
                            </p>
                            <Badge variant="teal">
                              {formatCategoryLabel(goal.category)}
                            </Badge>
                          </div>
                          <div className="mt-1.5 flex items-center justify-between text-xs text-[#5a6d66]">
                            <span>
                              {formatNumber(goal.current_value, 2)}
                              {target !== null
                                ? ` / ${formatNumber(goal.target_value, 2)}`
                                : ""}{" "}
                              {goal.unit}
                            </span>
                            {percent !== null ? <span>{percent}%</span> : null}
                          </div>
                          {percent !== null ? (
                            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#e2ebe7]">
                              <div
                                className="h-full rounded-full bg-[#1f6f62] transition-all"
                                style={{ width: `${percent}%` }}
                              />
                            </div>
                          ) : null}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </CardContent>
            </Card>

            {/* Recent Activities */}
            <Card>
              <CardHeader className="flex-row items-center justify-between">
                <div>
                  <CardTitle>Recent Supportive Activities</CardTitle>
                  <CardDescription>
                    Activities logged from your personal routine
                  </CardDescription>
                </div>
                <Link
                  href="/observations#activities"
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#1f6f62] hover:underline"
                >
                  Log activity <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </CardHeader>
              <CardContent>
                {recentLogs.length === 0 ? (
                  <EmptyState
                    icon={Activity}
                    title="No activity logs recorded"
                    description="Track walks, mindfulness, rest, or social check-ins alongside your daily observations."
                    action={
                      <Link href="/observations#activities">
                        <Button size="sm" variant="secondary">
                          Log Activity
                        </Button>
                      </Link>
                    }
                  />
                ) : (
                  <ul className="divide-y divide-[#edf2ef]">
                    {recentLogs.map((log) => (
                      <li
                        key={log.id}
                        className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-[#14221e]">
                            {log.activity_name}
                          </p>
                          <p className="text-xs text-[#5a6d66]">
                            {formatDisplayDate(log.performed_date)} •{" "}
                            {formatCategoryLabel(log.activity_category)}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <Badge variant="neutral">
                            {log.duration_minutes} min
                          </Badge>
                          <Badge variant="slate">
                            {formatCategoryLabel(log.intensity)}
                          </Badge>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>

            {/* Notifications Summary & Quick Links */}
            <Card>
              <CardHeader className="flex-row items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    Notifications
                    {unreadCount > 0 ? (
                      <Badge variant="teal">{unreadCount} unread</Badge>
                    ) : null}
                  </CardTitle>
                  <CardDescription>
                    Care Circle updates and gentle reminders
                  </CardDescription>
                </div>
                <Link
                  href="/settings#notifications"
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#1f6f62] hover:underline"
                >
                  Notification center <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </CardHeader>
              <CardContent className="space-y-4">
                {notifications.length === 0 ? (
                  <EmptyState
                    icon={Bell}
                    title="No notifications"
                    description="Care Circle invitations and reminders will appear here."
                  />
                ) : (
                  <ul className="space-y-2.5">
                    {notifications.map((note) => (
                      <li
                        key={note.id}
                        className="rounded-lg border border-[#edf2ef] bg-[#fafcfb] px-3 py-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-semibold text-[#14221e]">
                            {note.title}
                          </p>
                          {!note.is_read ? (
                            <Badge variant="teal">Unread</Badge>
                          ) : null}
                        </div>
                        <p className="mt-1 text-xs text-[#4e615b]">
                          {note.message}
                        </p>
                        <p className="mt-1 text-[11px] text-[#73867f]">
                          {formatDisplayDateTime(note.created_at)}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}

                <div className="grid grid-cols-2 gap-2.5 border-t border-[#edf2ef] pt-3">
                  <Link
                    href="/insights"
                    className="flex items-center gap-2 rounded-lg border border-[#dfe7e3] px-3 py-2 text-xs font-medium text-[#14221e] hover:bg-[#f2f6f4]"
                  >
                    <LineChart className="h-4 w-4 text-[#1f6f62]" />
                    Explore Insights
                  </Link>
                  <Link
                    href="/care-circle"
                    className="flex items-center gap-2 rounded-lg border border-[#dfe7e3] px-3 py-2 text-xs font-medium text-[#14221e] hover:bg-[#f2f6f4]"
                  >
                    <Users className="h-4 w-4 text-[#1f6f62]" />
                    Care Circle
                  </Link>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </AppShell>
  );
}
