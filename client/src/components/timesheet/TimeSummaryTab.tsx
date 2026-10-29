"use client";

import { useState } from "react";
import { Area, AreaChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useMyTimeSummary } from "@/hooks/timesheets/useTimesheet";
import { addDays, formatMinutes, mondayOf } from "@/lib/timesheet";
import { ListSkeleton } from "@/components/common/LoadingSkeleton";

const fmtDay = (value: string) =>
  new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", timeZone: "UTC" }).format(new Date(`${value}T00:00:00.000Z`));
const toHours = (minutes: number) => Math.round((minutes / 60) * 100) / 100;

export function TimeSummaryTab() {
  const [from, setFrom] = useState(() => addDays(mondayOf(), -26 * 7));
  const [to, setTo] = useState(() => addDays(mondayOf(), 6));
  const query = useMyTimeSummary(from, to);
  const summary = query.data;

  const data = (summary?.weeks ?? []).map((w) => ({
    label: `${fmtDay(w.weekStart)} - ${fmtDay(addDays(w.weekStart, 6))}`,
    billable: toHours(w.billableMinutes),
    nonBillable: toHours(w.nonBillableMinutes),
    timeOff: toHours(w.timeOffMinutes),
  }));

  return (
    <section className="rounded-lg border border-border bg-card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Timesheet Hours</h2>
          <p className="text-sm text-muted-foreground">Billable hours vs Non-Billable hours</p>
        </div>
        <div className="flex items-center gap-1 text-sm">
          <input type="date" value={from} onChange={(e) => e.target.value && setFrom(e.target.value)} aria-label="From date" className="rounded-md border border-input bg-background px-2 py-1" />
          <span className="text-muted-foreground">-</span>
          <input type="date" value={to} onChange={(e) => e.target.value && setTo(e.target.value)} aria-label="To date" className="rounded-md border border-input bg-background px-2 py-1" />
        </div>
      </div>

      {summary && (
        <div className="mt-4 flex flex-wrap gap-x-8 gap-y-2 text-sm">
          <span><span className="text-muted-foreground">Logged </span><b>{formatMinutes(summary.totals.loggedMinutes)}</b></span>
          <span><span className="text-muted-foreground">Expected </span><b>{formatMinutes(summary.totals.expectedMinutes)}</b></span>
          <span><span className="text-muted-foreground">Billable </span><b>{formatMinutes(summary.totals.billableMinutes)}</b></span>
          <span><span className="text-muted-foreground">Non-billable </span><b>{formatMinutes(summary.totals.nonBillableMinutes)}</b></span>
          <span><span className="text-muted-foreground">Time off </span><b>{formatMinutes(summary.totals.timeOffMinutes)}</b></span>
        </div>
      )}

      {query.error ? (
        <p role="alert" className="mt-6 text-sm text-destructive">{query.error.message}</p>
      ) : query.isLoading ? (
        <ListSkeleton label="Loading" rows={5} className="mt-6" />
      ) : data.length === 0 ? (
        <p className="py-20 text-center text-sm text-muted-foreground">There is no time recorded in this date range.</p>
      ) : (
        <div className="mt-4 h-105 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
              <CartesianGrid stroke="rgba(128,128,128,0.22)" vertical={false} />
              <XAxis dataKey="label" angle={-90} textAnchor="end" interval={0} height={110} tick={{ fontSize: 11, fill: "currentColor" }} stroke="rgba(128,128,128,0.4)" />
              <YAxis tick={{ fontSize: 12, fill: "currentColor" }} stroke="rgba(128,128,128,0.4)" allowDecimals={false} />
              <Tooltip
                formatter={(value, name) => [`${value} h`, name]}
                contentStyle={{ background: "var(--popover)", color: "var(--popover-foreground)", border: "1px solid var(--border)", borderRadius: 8 }}
              />
              <Legend verticalAlign="bottom" />
              <Area type="linear" dataKey="nonBillable" name="Non Billable Hours" stackId="h" stroke="var(--chart-2)" fill="var(--chart-2)" fillOpacity={0.55} />
              <Area type="linear" dataKey="billable" name="Billable Hours" stackId="h" stroke="var(--chart-1)" fill="var(--chart-1)" fillOpacity={0.7} />
              <Area type="linear" dataKey="timeOff" name="Time off" stackId="h" stroke="var(--chart-3)" fill="var(--chart-3)" fillOpacity={0.5} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}
