"use client";

import { Activity } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { EmptyState } from "@/components/ui";
import type { ActivityCategorySummary } from "@/lib/insights/aggregations";

export function ActivityBreakdownChart({
  data,
}: {
  data: ActivityCategorySummary[];
}) {
  if (data.length === 0) {
    return (
      <EmptyState
        icon={Activity}
        title="No logged activities in this date range"
        description="Log supportive activities on the Observations page to view total minutes by category."
      />
    );
  }

  return (
    <div className="space-y-3" data-testid="activity-breakdown-chart">
      <div className="h-64 w-full">
        <ResponsiveContainer
          width="100%"
          height="100%"
          initialDimension={{ width: 640, height: 256 }}
        >
          <BarChart
            data={data}
            margin={{ top: 8, right: 16, left: -8, bottom: 4 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#e4ece8" />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 12, fill: "#4e615b" }}
              stroke="#cdd9d4"
            />
            <YAxis
              tick={{ fontSize: 12, fill: "#4e615b" }}
              stroke="#cdd9d4"
            />
            <Tooltip
              contentStyle={{
                borderRadius: "8px",
                border: "1px solid #d7e2dd",
                fontSize: "12px",
              }}
            />
            <Bar
              dataKey="totalMinutes"
              name="Total Minutes"
              fill="#0f766e"
              radius={[4, 4, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="flex flex-wrap gap-2">
        {data.map((item) => (
          <span
            key={item.category}
            className="rounded-md bg-[#f1f5f3] px-2.5 py-1 text-xs text-[#2d4840]"
          >
            {item.label}: {item.totalMinutes} min ({item.sessionCount}{" "}
            {item.sessionCount === 1 ? "session" : "sessions"})
          </span>
        ))}
      </div>
    </div>
  );
}
