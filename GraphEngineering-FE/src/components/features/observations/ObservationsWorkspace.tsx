"use client";

import { BookHeart, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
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
  FieldLabel,
  Input,
  Select,
  Spinner,
} from "@/components/ui";
import {
  useDeleteObservation,
  useObservations,
} from "@/hooks/useObservations";
import { getErrorMessage } from "@/lib/api";
import { formatDisplayDate, formatNumber } from "@/lib/utils";
import type { Observation, ObservationFilters } from "@/types";
import { ActivityLoggerPanel } from "./ActivityLoggerPanel";
import { ObservationForm } from "./ObservationForm";

export function ObservationsWorkspace() {
  const [observedDate, setObservedDate] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [hasJournal, setHasJournal] = useState<"all" | "true" | "false">("all");
  const [page, setPage] = useState(1);

  const [editingObservation, setEditingObservation] =
    useState<Observation | null>(null);
  const [linkedObservationId, setLinkedObservationId] = useState("");

  const filters: ObservationFilters = {
    observed_date: observedDate || undefined,
    start_date: startDate || undefined,
    end_date: endDate || undefined,
    has_journal:
      hasJournal === "all" ? undefined : hasJournal === "true",
    page,
    page_size: 10,
  };

  const observationsQuery = useObservations(filters);
  const deleteMutation = useDeleteObservation();

  const observations = observationsQuery.data?.results ?? [];
  const totalCount = observationsQuery.data?.count ?? 0;

  function clearFilters() {
    setObservedDate("");
    setStartDate("");
    setEndDate("");
    setHasJournal("all");
    setPage(1);
  }

  return (
    <AppShell
      title="Observations & Journals"
      subtitle="Log daily mood, stress, energy, sleep, journal reflections, and supportive activities"
    >
      <div className="space-y-6">
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <ObservationForm
              editingObservation={editingObservation}
              onCancelEdit={() => setEditingObservation(null)}
              onSaved={(saved) => {
                setEditingObservation(null);
                setLinkedObservationId(saved.id);
              }}
            />
          </div>
          <div className="lg:col-span-5">
            <ActivityLoggerPanel
              observations={observations}
              linkedObservationId={linkedObservationId}
              onLinkedObservationChange={setLinkedObservationId}
            />
          </div>
        </div>

        {/* History & Filters */}
        <Card>
          <CardHeader className="flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>Observation History</CardTitle>
              <CardDescription>
                {totalCount} check-in{totalCount === 1 ? "" : "s"} matching your
                current filters
              </CardDescription>
            </div>
            <Button variant="outline" size="sm" onClick={clearFilters}>
              Reset filters
            </Button>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-4">
              <div>
                <FieldLabel htmlFor="filter-exact-date">Exact date</FieldLabel>
                <Input
                  id="filter-exact-date"
                  type="date"
                  value={observedDate}
                  onChange={(e) => {
                    setObservedDate(e.target.value);
                    setPage(1);
                  }}
                />
              </div>
              <div>
                <FieldLabel htmlFor="filter-start-date">Start date</FieldLabel>
                <Input
                  id="filter-start-date"
                  type="date"
                  value={startDate}
                  onChange={(e) => {
                    setStartDate(e.target.value);
                    setPage(1);
                  }}
                />
              </div>
              <div>
                <FieldLabel htmlFor="filter-end-date">End date</FieldLabel>
                <Input
                  id="filter-end-date"
                  type="date"
                  value={endDate}
                  onChange={(e) => {
                    setEndDate(e.target.value);
                    setPage(1);
                  }}
                />
              </div>
              <div>
                <FieldLabel htmlFor="filter-journal">Journal filter</FieldLabel>
                <Select
                  id="filter-journal"
                  value={hasJournal}
                  onChange={(e) => {
                    setHasJournal(e.target.value as "all" | "true" | "false");
                    setPage(1);
                  }}
                >
                  <option value="all">All entries</option>
                  <option value="true">With journal only</option>
                  <option value="false">Without journal</option>
                </Select>
              </div>
            </div>

            {observationsQuery.isLoading ? (
              <Spinner label="Loading observations..." />
            ) : observationsQuery.isError ? (
              <Alert variant="error">
                {getErrorMessage(observationsQuery.error)}
              </Alert>
            ) : observations.length === 0 ? (
              <EmptyState
                icon={BookHeart}
                title="No observations found"
                description="No check-ins match these filters yet. Use the form above to record your first observation."
              />
            ) : (
              <div className="space-y-3">
                {observations.map((obs) => (
                  <article
                    key={obs.id}
                    className="rounded-xl border border-[#dfe7e3] bg-[#fafcfb] p-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h3 className="text-sm font-semibold text-[#14221e]">
                          {formatDisplayDate(obs.observed_date)}
                        </h3>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {obs.mood_record ? (
                            <Badge variant="teal">
                              Mood {obs.mood_record.rating}/10
                              {obs.mood_record.label
                                ? ` (${obs.mood_record.label})`
                                : ""}
                            </Badge>
                          ) : null}
                          {obs.stress_record ? (
                            <Badge variant="amber">
                              Stress {obs.stress_record.rating}/10
                            </Badge>
                          ) : null}
                          {obs.energy_record ? (
                            <Badge variant="emerald">
                              Energy {obs.energy_record.rating}/10
                            </Badge>
                          ) : null}
                          {obs.fatigue_level !== null ? (
                            <Badge variant="rose">
                              Fatigue {obs.fatigue_level}/10
                            </Badge>
                          ) : null}
                          {obs.sleep_record ? (
                            <Badge variant="slate">
                              Sleep{" "}
                              {formatNumber(obs.sleep_record.duration_hours)}h
                              {obs.sleep_record.quality_rating
                                ? ` (Quality ${obs.sleep_record.quality_rating}/10)`
                                : ""}
                            </Badge>
                          ) : null}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => setEditingObservation(obs)}
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          Edit
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => setLinkedObservationId(obs.id)}
                        >
                          Link Activity
                        </Button>
                        <button
                          type="button"
                          aria-label={`Delete observation from ${obs.observed_date}`}
                          disabled={deleteMutation.isPending}
                          onClick={() => deleteMutation.mutate(obs.id)}
                          className="rounded-lg p-2 text-rose-700 hover:bg-rose-50"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    {obs.stress_record?.triggers ? (
                      <p className="mt-2.5 text-xs text-[#4e615b]">
                        <span className="font-medium text-[#22352f]">
                          Triggers:
                        </span>{" "}
                        {obs.stress_record.triggers}
                      </p>
                    ) : null}

                    {obs.journal_text ? (
                      <p className="mt-2.5 whitespace-pre-line rounded-lg border border-[#e6eeea] bg-white px-3.5 py-2.5 text-sm text-[#14221e]">
                        {obs.journal_text}
                      </p>
                    ) : null}

                    {obs.notes ? (
                      <p className="mt-2 text-xs text-[#5a6d66]">
                        Note: {obs.notes}
                      </p>
                    ) : null}
                  </article>
                ))}

                {/* Pagination */}
                <div className="flex items-center justify-between border-t border-[#edf2ef] pt-3">
                  <span className="text-xs text-[#5a6d66]">Page {page}</span>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={!observationsQuery.data?.previous || page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                    >
                      Previous
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={!observationsQuery.data?.next}
                      onClick={() => setPage((p) => p + 1)}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
