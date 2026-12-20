"use client";

import { LineChart as LineChartIcon } from "lucide-react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { EmptyState } from "@/components/ui";
import type { WellnessTrendPoint } from "@/lib/insights/aggregations";

export function WellnessTrendsChart({ data }: { data: WellnessTrendPoint[] }) {
  if (data.length === 0) {
    return (
      <EmptyState
        icon={LineChartIcon}
        title="No wellness ratings in this date range"
        description="Log daily observations with mood, stress, energy, or fatigue ratings to view real trends over time."
      />
    );
  }

  return (
    <div className="space-y-3" data-testid="wellness-trends-chart">
      <div className="h-72 w-full">
        <ResponsiveContainer
          width="100%"
          height="100%"
          initialDimension={{ width: 640, height: 288 }}
        >
          <LineChart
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
              domain={[1, 10]}
              ticks={[1, 2, 4, 6, 8, 10]}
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
            <Line
              type="monotone"
              dataKey="mood"
              name="Mood"
              stroke="#1f6f62"
              strokeWidth={2}
              dot={{ r: 3 }}
              connectNulls
            />
            <Line
              type="monotone"
              dataKey="energy"
              name="Energy"
              stroke="#2563eb"
              strokeWidth={2}
              dot={{ r: 3 }}
              connectNulls
            />
            <Line
              type="monotone"
              dataKey="stress"
              name="Stress"
              stroke="#d97706"
              strokeWidth={2}
              dot={{ r: 3 }}
              connectNulls
            />
            <Line
              type="monotone"
              dataKey="fatigue"
              name="Fatigue"
              stroke="#be123c"
              strokeWidth={2}
              strokeDasharray="4 4"
              dot={{ r: 3 }}
              connectNulls
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <p className="text-xs text-[#5a6d66]">
        Showing {data.length} check-in{data.length === 1 ? "" : "s"} plotted
        directly from your recorded observations (1–10 scale).
      </p>
    </div>
  );
}
