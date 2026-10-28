"use client";

import { useState } from "react";
import { ChevronDown, Info } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useAttendanceStats } from "@/hooks/attendance/useAttendanceLog";
import { formatMinutes } from "@/lib/attendance";
import { periodRange, type Period } from "@/lib/attendance-log";

export function AttendanceStatsCard({ today }: { today: string }) {
  const [period, setPeriod] = useState<Period>("LAST_WEEK");
  const [customRange, setCustomRange] = useState(() => periodRange("LAST_30_DAYS", today));
  const query = useAttendanceStats(period, period === "CUSTOM_RANGE" ? customRange : undefined);
  const stats = query.data;

  const selectPeriod = (next: Period) => {
    setPeriod(next);
    if (next === "CUSTOM_RANGE") setCustomRange(periodRange("LAST_30_DAYS", today));
  };
  const updateRange = (key: "from" | "to", value: string) =>
    setCustomRange((current) => ({ ...current, [key]: value }));

  return (
    <section className="flex min-w-0 flex-col gap-3">
      <h1 className="text-xl font-medium tracking-tight">Attendance Stats</h1>
      <Card className="min-h-[250px] flex-1 gap-3 rounded-md border p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <label className="relative inline-flex items-center">
            <span className="sr-only">Stats period</span>
            <select
              value={period}
              onChange={(event) => selectPeriod(event.target.value as Period)}
              className="h-9 appearance-none rounded-md border-0 bg-transparent pr-6 text-sm font-medium text-foreground outline-none"
            >
              <option value="LAST_WEEK">Last Week</option>
              <option value="LAST_MONTH">Last Month</option>
              <option value="CUSTOM_RANGE">Custom Range</option>
            </select>
            <ChevronDown aria-hidden="true" className="pointer-events-none absolute right-1 size-4" />
          </label>
          <span title="Average hours and on-time arrival for the selected period">
            <Info aria-label="Attendance stats information" className="size-4 text-muted-foreground" />
          </span>
        </div>
        {period === "CUSTOM_RANGE" && (
          <div className="flex flex-wrap gap-2">
            <Input
              aria-label="Stats start date"
              type="date"
              value={customRange.from}
              max={customRange.to}
              onChange={(event) => updateRange("from", event.target.value)}
              className="w-auto"
            />
            <Input
              aria-label="Stats end date"
              type="date"
              value={customRange.to}
              min={customRange.from}
              max={today}
              onChange={(event) => updateRange("to", event.target.value)}
              className="w-auto"
            />
          </div>
        )}
        {query.isLoading && <p role="status" className="text-sm text-muted-foreground">Loading stats...</p>}
        {query.isError && <p role="alert" className="text-sm text-destructive">Could not load attendance stats.</p>}
        {stats && (
          <div className="mt-auto space-y-0">
            <div className="grid grid-cols-[minmax(112px,1fr)_0.8fr_1fr] items-center gap-2 border-b pb-3 text-xs uppercase tracking-wide text-muted-foreground">
              <span />
              <span>Avg hrs / day</span>
              <span>On-time arrival</span>
            </div>
            {[
              { title: "Me", value: stats.me, icon: "●" },
              { title: "My Team", value: stats.team, icon: "◉" },
            ].map(({ title, value, icon }) => (
              <div key={title} className="grid grid-cols-[minmax(112px,1fr)_0.8fr_1fr] items-center gap-2 border-b last:border-0 py-4">
                <span className="flex items-center gap-2 font-medium">
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary/15 text-primary">{icon}</span>
                  {title}
                </span>
                <span className="text-xl font-medium">{formatMinutes(value.avgMinutesPerDay)}</span>
                <span className="text-xl font-medium">{value.onTimePercent}%</span>
              </div>
            ))}
          </div>
        )}
      </Card>
    </section>
  );
}
