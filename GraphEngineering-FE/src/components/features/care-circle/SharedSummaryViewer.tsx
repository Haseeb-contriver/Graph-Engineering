"use client";

import { Eye, Lock } from "lucide-react";
import { useState } from "react";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  FieldLabel,
  Input,
  Spinner,
} from "@/components/ui";
import { useSharedSummary } from "@/hooks/useCareCircle";
import { getErrorMessage } from "@/lib/api";
import {
  formatCategoryLabel,
  formatDisplayDate,
  formatNumber,
} from "@/lib/utils";
import { CARE_CIRCLE_PERMISSION_META } from "@/lib/validators/care-circle";

export function SharedSummaryViewer({
  membershipId,
  onClose,
}: {
  membershipId: string;
  onClose: () => void;
}) {
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const dateRangeValid = !startDate || !endDate || startDate <= endDate;

  const summaryQuery = useSharedSummary(
    membershipId,
    {
      start_date: startDate || undefined,
      end_date: endDate || undefined,
    },
    dateRangeValid
  );

  const summary = summaryQuery.data;

  return (
    <Card className="border-[#1f6f62]/30">
      <CardHeader className="flex-row items-start justify-between gap-3 bg-[#f2f8f6]">
        <div>
          <CardTitle className="flex items-center gap-2">
            <Eye className="h-4 w-4 text-[#1f6f62]" aria-hidden="true" />
            Permission-Enforced Shared Summary
          </CardTitle>
          <CardDescription>
            Showing only categories explicitly permitted by the Care Circle owner.
          </CardDescription>
        </div>
        <Button size="sm" variant="outline" onClick={onClose}>
          Close summary
        </Button>
      </CardHeader>
      <CardContent className="space-y-5 pt-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <FieldLabel htmlFor="shared-start-date">
              Filter start date
            </FieldLabel>
            <Input
              id="shared-start-date"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>
          <div>
            <FieldLabel htmlFor="shared-end-date">Filter end date</FieldLabel>
            <Input
              id="shared-end-date"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>
        </div>

        {!dateRangeValid ? (
          <Alert variant="error">
            Start date cannot be after end date.
          </Alert>
        ) : summaryQuery.isLoading ? (
          <Spinner label="Loading shared summary..." />
        ) : summaryQuery.isError ? (
          <Alert variant="error">{getErrorMessage(summaryQuery.error)}</Alert>
        ) : summary ? (
          <div className="space-y-5">
            <div className="rounded-lg border border-[#dfe7e3] bg-[#fafcfb] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-[#14221e]">
                    {summary.owner_display_name}
                  </p>
                  <p className="text-xs text-[#5a6d66]">
                    {summary.relationship_label || "Care Circle Connection"}
                  </p>
                </div>
                <Badge variant="emerald">{formatCategoryLabel(summary.status)}</Badge>
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {CARE_CIRCLE_PERMISSION_META.map((perm) => {
                  const granted = summary.permissions[perm.key];
                  return (
                    <Badge
                      key={perm.key}
                      variant={granted ? "teal" : "neutral"}
                    >
                      {perm.label}: {granted ? "Shared" : "Private"}
                    </Badge>
                  );
                })}
              </div>
            </div>

            {/* Observations */}
            <section className="space-y-2">
              <h3 className="text-sm font-semibold text-[#14221e]">
                Shared Observations
              </h3>
              {summary.observations === null ? (
                <div className="flex items-center gap-2 rounded-lg border border-dashed border-[#cdd9d4] bg-[#fafcfb] px-4 py-3 text-xs text-[#5a6d66]">
                  <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
                  Observations and journal reflections are kept private by the
                  owner.
                </div>
              ) : summary.observations.length === 0 ? (
                <p className="text-xs text-[#5a6d66]">
                  No observations recorded in this date range.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {summary.observations.map((obs) => (
                    <div
                      key={obs.id}
                      className="rounded-lg border border-[#dfe7e3] bg-white p-3 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-[#14221e]">
                          {formatDisplayDate(obs.observed_date)}
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {summary.permissions.allow_mood && obs.mood_record ? (
                            <Badge variant="teal">
                              Mood {obs.mood_record.rating}/10
                              {obs.mood_record.label
                                ? ` (${obs.mood_record.label})`
                                : ""}
                            </Badge>
                          ) : null}
                          {summary.permissions.allow_stress &&
                          obs.stress_record ? (
                            <Badge variant="amber">
                              Stress {obs.stress_record.rating}/10
                            </Badge>
                          ) : null}
                          {summary.permissions.allow_energy &&
                          obs.energy_record ? (
                            <Badge variant="emerald">
                              Energy {obs.energy_record.rating}/10
                            </Badge>
                          ) : null}
                          {summary.permissions.allow_energy &&
                          obs.fatigue_level !== undefined &&
                          obs.fatigue_level !== null ? (
                            <Badge variant="rose">
                              Fatigue {obs.fatigue_level}/10
                            </Badge>
                          ) : null}
                          {summary.permissions.allow_sleep &&
                          obs.sleep_record ? (
                            <Badge variant="slate">
                              Sleep{" "}
                              {formatNumber(obs.sleep_record.duration_hours)}h
                            </Badge>
                          ) : null}
                        </div>
                      </div>
                      {summary.permissions.allow_journals && obs.journal_text ? (
                        <p className="mt-2 rounded bg-[#f6f8f7] p-2.5 text-[#14221e]">
                          {obs.journal_text}
                        </p>
                      ) : null}
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Activities */}
            <section className="space-y-2">
              <h3 className="text-sm font-semibold text-[#14221e]">
                Shared Activities
              </h3>
              {summary.activities === null ? (
                <div className="flex items-center gap-2 rounded-lg border border-dashed border-[#cdd9d4] bg-[#fafcfb] px-4 py-3 text-xs text-[#5a6d66]">
                  <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
                  Activity logs are not shared with this connection.
                </div>
              ) : summary.activities.length === 0 ? (
                <p className="text-xs text-[#5a6d66]">
                  No activity logs in this date range.
                </p>
              ) : (
                <ul className="space-y-2">
                  {summary.activities.map((act) => (
                    <li
                      key={act.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#dfe7e3] bg-white px-3 py-2 text-xs"
                    >
                      <div>
                        <span className="font-semibold text-[#14221e]">
                          {act.activity_name}
                        </span>{" "}
                        <span className="text-[#5a6d66]">
                          ({formatDisplayDate(act.performed_date)})
                        </span>
                        {summary.permissions.allow_journals && act.notes ? (
                          <p className="mt-0.5 text-[#4e615b]">{act.notes}</p>
                        ) : null}
                      </div>
                      <Badge variant="neutral">
                        {act.duration_minutes} min •{" "}
                        {formatCategoryLabel(act.intensity)}
                      </Badge>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* Goals */}
            <section className="space-y-2">
              <h3 className="text-sm font-semibold text-[#14221e]">
                Shared Goals
              </h3>
              {summary.goals === null ? (
                <div className="flex items-center gap-2 rounded-lg border border-dashed border-[#cdd9d4] bg-[#fafcfb] px-4 py-3 text-xs text-[#5a6d66]">
                  <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
                  Personal goals are not shared with this connection.
                </div>
              ) : summary.goals.length === 0 ? (
                <p className="text-xs text-[#5a6d66]">No active shared goals.</p>
              ) : (
                <ul className="space-y-2">
                  {summary.goals.map((goal) => (
                    <li
                      key={goal.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#dfe7e3] bg-white px-3 py-2 text-xs"
                    >
                      <div>
                        <span className="font-semibold text-[#14221e]">
                          {goal.title}
                        </span>
                        <p className="text-[#5a6d66]">
                          {formatNumber(goal.current_value, 2)}
                          {goal.target_value
                            ? ` / ${formatNumber(goal.target_value, 2)}`
                            : ""}{" "}
                          {goal.unit}
                        </p>
                      </div>
                      <Badge variant="teal">
                        {formatCategoryLabel(goal.status)}
                      </Badge>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
