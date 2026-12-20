"use client";

import { Moon } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { EmptyState } from "@/components/ui";
import type { SleepTrendPoint } from "@/lib/insights/aggregations";

export function SleepTrendsChart({ data }: { data: SleepTrendPoint[] }) {
  if (data.length === 0) {
    return (
      <EmptyState
        icon={Moon}
        title="No sleep records in this date range"
        description="Add sleep duration and optional sleep quality to your daily observations to visualize your sleep pattern."
      />
    );
  }

  return (
    <div className="space-y-3" data-testid="sleep-trends-chart">
      <div className="h-64 w-full">
        <ResponsiveContainer
          width="100%"
          height="100%"
          initialDimension={{ width: 640, height: 256 }}
        >
          <BarChart
            data={data}
            margin={{ top: 8, right: 16, left: -12, bottom: 4 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#e4ece8" />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 12, fill: "#4e615b" }}
              stroke="#cdd9d4"
            />
            <YAxis
              domain={[0, 14]}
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
            <Legend wrapperStyle={{ fontSize: "12px" }} />
            <Bar
              dataKey="durationHours"
              name="Sleep Duration (hrs)"
              fill="#1f6f62"
              radius={[4, 4, 0, 0]}
            />
            <Bar
              dataKey="qualityRating"
              name="Sleep Quality (1-10)"
              fill="#6366f1"
              radius={[4, 4, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <p className="text-xs text-[#5a6d66]">
        Showing {data.length} sleep record{data.length === 1 ? "" : "s"} in the
        selected range.
      </p>
    </div>
  );
}
