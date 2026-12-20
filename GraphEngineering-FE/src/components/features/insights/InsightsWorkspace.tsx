"use client";

import { LineChart } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ActivityBreakdownChart,
  SleepTrendsChart,
  WellnessTrendsChart,
} from "@/components/charts";
import { AppShell } from "@/components/layout";
import {
  Alert,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  FieldLabel,
  Input,
  Spinner,
} from "@/components/ui";
import { useActivityLogsRange } from "@/hooks/useActivities";
import { useObservationsRange } from "@/hooks/useObservations";
import { getErrorMessage } from "@/lib/api";
import {
  buildActivityCategoryBreakdown,
  buildInsightsSummary,
  buildSleepTrendSeries,
  buildWellnessTrendSeries,
} from "@/lib/insights/aggregations";
import { getDaysAgoIsoDate, getTodayIsoDate } from "@/lib/utils";

const PRESETS = [
  { label: "7 days", days: 6 },
  { label: "14 days", days: 13 },
  { label: "30 days", days: 29 },
  { label: "90 days", days: 89 },
] as const;

export function InsightsWorkspace() {
  const [startDate, setStartDate] = useState(() => getDaysAgoIsoDate(29));
  const [endDate, setEndDate] = useState(() => getTodayIsoDate());

  const dateRangeValid = !startDate || !endDate || startDate <= endDate;

  const observationsQuery = useObservationsRange(
    startDate || undefined,
    endDate || undefined,
    dateRangeValid
  );
  const activityLogsQuery = useActivityLogsRange(
    startDate || undefined,
    endDate || undefined,
    dateRangeValid
  );

  const observations = useMemo(
    () => observationsQuery.data ?? [],
    [observationsQuery.data]
  );
  const activityLogs = useMemo(
    () => activityLogsQuery.data ?? [],
    [activityLogsQuery.data]
  );

  const summary = useMemo(
    () => buildInsightsSummary(observations, activityLogs),
    [observations, activityLogs]
  );
  const wellnessSeries = useMemo(
    () => buildWellnessTrendSeries(observations),
    [observations]
  );
  const sleepSeries = useMemo(
    () => buildSleepTrendSeries(observations),
    [observations]
  );
  const activityBreakdown = useMemo(
    () => buildActivityCategoryBreakdown(activityLogs),
    [activityLogs]
  );

  const isLoading =
    observationsQuery.isLoading || activityLogsQuery.isLoading;
  const hasAnyData = observations.length > 0 || activityLogs.length > 0;

  return (
    <AppShell
      title="Personal Wellness Insights"
      subtitle="Trends and summaries computed solely from your recorded observations and activity logs"
    >
      <div className="space-y-6">
        <Alert variant="info">
          Charts and averages below are calculated strictly from your real
          entries in <code>/api/v1/observations/</code> and{" "}
          <code>/api/v1/activities/logs/</code>. We never generate synthetic
          trends or placeholder metrics.
        </Alert>

        {/* Date Range Controls */}
        <Card>
          <CardContent className="flex flex-wrap items-end justify-between gap-4 pt-4">
            <div className="flex flex-wrap items-center gap-2">
              {PRESETS.map((preset) => (
                <Button
                  key={preset.label}
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setStartDate(getDaysAgoIsoDate(preset.days));
                    setEndDate(getTodayIsoDate());
                  }}
                >
                  Last {preset.label}
                </Button>
              ))}
            </div>

            <div className="flex flex-wrap items-end gap-3">
              <div>
                <FieldLabel htmlFor="insights-start-date">Start date</FieldLabel>
                <Input
                  id="insights-start-date"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
              </div>
              <div>
                <FieldLabel htmlFor="insights-end-date">End date</FieldLabel>
                <Input
                  id="insights-end-date"
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {!dateRangeValid ? (
          <Alert variant="error">
            Start date cannot be later than end date.
          </Alert>
        ) : observationsQuery.isError || activityLogsQuery.isError ? (
          <Alert variant="error">
            {getErrorMessage(
              observationsQuery.error ?? activityLogsQuery.error
            )}
          </Alert>
        ) : isLoading ? (
          <Spinner label="Loading observations and activity logs..." />
        ) : (
          <>
            {/* Summary Cards */}
            <section
              aria-label="Observed summary metrics"
              className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6"
            >
              <Card>
                <CardContent className="pt-4">
                  <p className="text-xs font-medium text-[#5a6d66]">
                    Check-Ins
                  </p>
                  <p className="mt-1 text-xl font-semibold text-[#14221e]">
                    {summary.totalObservations}
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-4">
                  <p className="text-xs font-medium text-[#5a6d66]">Avg Mood</p>
                  <p className="mt-1 text-xl font-semibold text-[#14221e]">
                    {summary.averageMood !== null
                      ? `${summary.averageMood}/10`
                      : "—"}
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-4">
                  <p className="text-xs font-medium text-[#5a6d66]">
                    Avg Stress
                  </p>
                  <p className="mt-1 text-xl font-semibold text-[#14221e]">
                    {summary.averageStress !== null
                      ? `${summary.averageStress}/10`
                      : "—"}
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-4">
                  <p className="text-xs font-medium text-[#5a6d66]">
                    Avg Energy
                  </p>
                  <p className="mt-1 text-xl font-semibold text-[#14221e]">
                    {summary.averageEnergy !== null
                      ? `${summary.averageEnergy}/10`
                      : "—"}
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-4">
                  <p className="text-xs font-medium text-[#5a6d66]">
                    Avg Sleep
                  </p>
                  <p className="mt-1 text-xl font-semibold text-[#14221e]">
                    {summary.averageSleepHours !== null
                      ? `${summary.averageSleepHours}h`
                      : "—"}
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-4">
                  <p className="text-xs font-medium text-[#5a6d66]">
                    Activity Time
                  </p>
                  <p className="mt-1 text-xl font-semibold text-[#14221e]">
                    {summary.totalActivityMinutes} min
                  </p>
                </CardContent>
              </Card>
            </section>

            {!hasAnyData ? (
              <EmptyState
                icon={LineChart}
                title="No wellness data recorded in this date range"
                description="Once you log daily observations or supportive activities within these dates, your real trend charts will appear here."
                action={
                  <Link href="/observations">
                    <Button size="sm">Log First Observation</Button>
                  </Link>
                }
              />
            ) : (
              <div className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>
                      Mood, Energy, Stress &amp; Fatigue Trends
                    </CardTitle>
                    <CardDescription>
                      Daily 1–10 ratings plotted chronologically across your
                      selected window
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <WellnessTrendsChart data={wellnessSeries} />
                  </CardContent>
                </Card>

                <div className="grid gap-6 lg:grid-cols-2">
                  <Card>
                    <CardHeader>
                      <CardTitle>Sleep Duration &amp; Quality</CardTitle>
                      <CardDescription>
                        Recorded sleep hours and self-rated sleep quality
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <SleepTrendsChart data={sleepSeries} />
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle>Activity Minutes by Category</CardTitle>
                      <CardDescription>
                        Total duration across {summary.totalActivitySessions}{" "}
                        logged activity session
                        {summary.totalActivitySessions === 1 ? "" : "s"}
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <ActivityBreakdownChart data={activityBreakdown} />
                    </CardContent>
                  </Card>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </AppShell>
  );
}
