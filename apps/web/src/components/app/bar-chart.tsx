"use client";

import { Bar, BarChart as Chart, CartesianGrid, XAxis, YAxis } from "recharts";
import { type ChartConfig, ChartContainer } from "@/components/ui/chart";
import { useDirection } from "@/components/ui/direction";

/** One bar as the page hands it over: its label and value already in the reader's language. */
export type ChartBar = { label: string; value: number; shown: string };

const config = { value: { label: "", color: "var(--mod)" } } satisfies ChartConfig;

/**
 * A bar chart in the section's accent colour. It is a picture only (aria-hidden, no recharts focus layer): the figure
 * around it carries the heading, the caption and a table of the same numbers, which every reader can reach. "rows" lays
 * the bars across with their labels beside them (statuses); "columns" stands them up along a time axis (days).
 *
 * "rows" is plain HTML: each bar starts at the reading start, so a right-to-left page mirrors it by itself, and a long
 * Arabic label wraps instead of running under the bar (recharts' vertical layout drew its tick labels over the bars once
 * mirrored). "columns" is recharts; its SVG is laid out left to right, since SVG text inherits the page's `direction` and
 * that flips recharts' text anchors, and in a right-to-left page its axes are reversed so the oldest day is on the right.
 */
export function BarChart({ data, shape }: { data: ChartBar[]; shape: "rows" | "columns" }) {
  const rtl = useDirection() === "rtl";
  if (shape === "rows") {
    const most = Math.max(1, ...data.map((d) => d.value));
    return (
      <div data-slot="chart" aria-hidden className="flex flex-col gap-2 text-xs">
        {data.map((d) => (
          <div key={d.label} className="grid grid-cols-[minmax(0,7rem)_1fr] items-center gap-3">
            <span data-slot="chart-label" className="leading-tight break-words text-muted-foreground">
              {d.label}
            </span>
            <span className="flex items-center gap-2">
              <span
                data-slot="chart-bar"
                className="h-6 min-w-1 rounded bg-mod"
                style={{ width: `calc((100% - 3rem) * ${d.value / most})` }}
              />
              <span className="tabular-nums text-foreground">{d.shown}</span>
            </span>
          </div>
        ))}
      </div>
    );
  }
  return (
    <ChartContainer config={config} aria-hidden dir="ltr" className="aspect-auto h-56 w-full">
      <Chart data={data} accessibilityLayer={false} margin={{ top: 8, bottom: 0, left: 0, right: 0 }}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="label" reversed={rtl} tickLine={false} axisLine={false} minTickGap={16} />
        <YAxis orientation={rtl ? "right" : "left"} width={32} allowDecimals={false} tickLine={false} axisLine={false} />
        <Bar dataKey="value" fill="var(--color-value)" radius={[3, 3, 0, 0]} isAnimationActive={false} />
      </Chart>
    </ChartContainer>
  );
}
