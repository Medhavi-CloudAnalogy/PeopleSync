"use client";

import { useMemo } from "react";
import type { ReactNode } from "react";
import {
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  CircleX,
  Clock3,
  MessageSquareText,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { Timesheet } from "@/hooks/timesheets/useTimesheet";
import type { TimesheetStatus } from "@/lib/timesheet";
import { addDays, displayDate, formatMinutes, mondayOf, weekDates } from "@/lib/timesheet";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const statusClass: Record<TimesheetStatus, string> = {
  EMPTY: "bg-muted text-muted-foreground",
  DRAFT: "bg-muted text-muted-foreground",
  SUBMITTED: "bg-accent/30 text-accent-foreground",
  PARTIALLY_APPROVED: "bg-accent/30 text-accent-foreground",
  APPROVED: "bg-primary/15 text-primary",
  REJECTED: "bg-destructive/10 text-destructive",
};

export function TimesheetStatusBadge({ status }: { status: TimesheetStatus }) {
  return (
    <Badge variant="outline" className={`border-transparent ${statusClass[status]}`}>
      {status.replaceAll("_", " ").toLowerCase()}
    </Badge>
  );
}

export function ReviewWeekNavigator({
  weekStart,
  onChange,
}: {
  weekStart: string;
  onChange: (weekStart: string) => void;
}) {
  const chooseDate = (value: string) => {
    if (!value) return;
    onChange(mondayOf(value));
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        aria-label="Previous week"
        onClick={() => onChange(addDays(weekStart, -7))}
        className="inline-flex size-9 items-center justify-center rounded-md border border-border bg-background text-foreground hover:bg-muted"
      >
        <ChevronLeft className="size-4" />
      </button>
      <span className="min-w-40 text-center text-sm font-medium">
        {displayDate(weekStart)} -{" "}
        {displayDate(addDays(weekStart, 6), { day: "2-digit", month: "short", year: "numeric" })}
      </span>
      <button
        type="button"
        aria-label="Next week"
        onClick={() => onChange(addDays(weekStart, 7))}
        className="inline-flex size-9 items-center justify-center rounded-md border border-border bg-background text-foreground hover:bg-muted"
      >
        <ChevronRight className="size-4" />
      </button>
      <button
        type="button"
        onClick={() => onChange(mondayOf())}
        className="h-9 rounded-md border border-border bg-background px-3 text-sm font-medium text-foreground hover:bg-muted"
      >
        This week
      </button>
      <label className="relative inline-flex size-9 cursor-pointer items-center justify-center rounded-md border border-border bg-background text-foreground hover:bg-muted">
        <CalendarDays className="size-4" />
        <span className="sr-only">Choose a week</span>
        <input
          type="date"
          aria-label="Choose a date in the week"
          value={weekStart}
          onChange={(event) => chooseDate(event.target.value)}
          className="absolute inset-0 cursor-pointer opacity-0"
        />
      </label>
    </div>
  );
}

export function TimesheetTotalsStrip({ timesheet }: { timesheet: Timesheet }) {
  const { totals } = timesheet;
  const percent = totals.expectedMinutes
    ? Math.min(100, (totals.loggedMinutes / totals.expectedMinutes) * 100)
    : 0;
  const metrics = [
    { label: "Billable", minutes: totals.billableMinutes },
    { label: "Non-billable", minutes: totals.nonBillableMinutes },
    { label: "Time off", minutes: totals.timeOffMinutes },
  ];

  return (
    <section aria-label="Timesheet totals" className="grid gap-4 border-b border-border px-4 py-4 sm:grid-cols-[minmax(190px,1fr)_repeat(3,minmax(90px,auto))] sm:items-center">
      <div>
        <div className="mb-1 flex justify-between text-xs text-muted-foreground">
          <span>Logged / expected</span>
          <span>{formatMinutes(totals.loggedMinutes)} / {formatMinutes(totals.expectedMinutes)}</span>
        </div>
        <Progress aria-label="Logged time progress" value={percent} className="h-2" />
      </div>
      {metrics.map((metric) => (
        <div key={metric.label} className="min-w-20">
          <p className="text-xs text-muted-foreground">{metric.label}</p>
          <p className="mt-1 text-sm font-semibold">{formatMinutes(metric.minutes)}</p>
        </div>
      ))}
    </section>
  );
}

function EntryState({ status }: { status: string }) {
  if (status === "APPROVED") {
    return <CheckCircle2 aria-label="Approved" className="size-3.5 text-primary" />;
  }
  if (status === "REJECTED") {
    return <CircleX aria-label="Rejected" className="size-3.5 text-destructive" />;
  }
  if (status === "SUBMITTED") {
    return <Clock3 aria-label="Submitted" className="size-3.5 text-accent-foreground" />;
  }
  return <Circle aria-label="Draft" className="size-3.5 text-muted-foreground" />;
}

export function ReviewTimesheetGrid({
  timesheet,
  actions,
}: {
  timesheet: Timesheet;
  actions: (row: Timesheet["rows"][number]) => ReactNode;
}) {
  const dates = useMemo(() => weekDates(timesheet.weekStart), [timesheet.weekStart]);
  const daysByDate = new Map(timesheet.days.map((day) => [day.date, day]));
  const entriesByTask = new Map(
    timesheet.rows.map((row) => [
      row.task.id,
      new Map(row.entries.map((entry) => [entry.date, entry])),
    ]),
  );
  const dayTotals = dates.map((date) =>
    timesheet.rows.reduce(
      (total, row) => total + (entriesByTask.get(row.task.id)?.get(date)?.minutes ?? 0),
      0,
    ),
  );
  const showTimeOff = timesheet.days.some((day) => day.timeOffMinutes > 0);

  return (
    <TooltipProvider>
      <div className="overflow-x-auto">
        <Table containerClassName="overflow-visible rounded-none border-0 bg-transparent shadow-none" className="[&_td]:whitespace-normal w-full min-w-295 border-collapse text-left text-sm">
          <TableHeader className="bg-muted/60 text-xs text-muted-foreground">
            <TableRow>
              <TableHead className="sticky left-0 z-1 min-w-64 bg-muted px-4 py-3 font-medium">Project / task</TableHead>
              {dates.map((date, index) => {
                const day = daysByDate.get(date);
                return (
                  <TableHead
                    key={date}
                    className={`min-w-24 px-2 py-3 text-center font-medium ${day?.isWeeklyOff ? "bg-muted/80" : ""}`}
                  >
                    <span className="block">{["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][index]}</span>
                    <span className="mt-0.5 block">{displayDate(date)}</span>
                  </TableHead>
                );
              })}
              <TableHead className="min-w-24 px-3 py-3 text-center font-medium">Total</TableHead>
              <TableHead className="min-w-52 px-4 py-3 text-right font-medium">Review</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody className="divide-y divide-border">
            {timesheet.rows.map((row) => {
              const entryByDate = entriesByTask.get(row.task.id);
              const total = row.entries.reduce((sum, entry) => sum + entry.minutes, 0);
              return (
                <TableRow key={row.task.id}>
                  <TableCell className="sticky left-0 z-1 bg-card px-4 py-3">
                    <div className="font-medium">{row.task.project.name}</div>
                    <div className="mt-0.5 text-sm">{row.task.name}</div>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <span>{row.task.code}</span>
                      <Badge variant="secondary">{row.task.kind.replaceAll("_", " ").toLowerCase()}</Badge>
                    </div>
                  </TableCell>
                  {dates.map((date) => {
                    const entry = entryByDate?.get(date);
                    return (
                      <TableCell
                        key={date}
                        className={`px-2 py-3 text-center ${daysByDate.get(date)?.isWeeklyOff ? "bg-muted/30" : ""}`}
                      >
                        {entry ? (
                          <span className="inline-flex items-center justify-center gap-1.5">
                            <span>{formatMinutes(entry.minutes)}</span>
                            <EntryState status={entry.status} />
                            {entry.comment && (
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <button
                                    type="button"
                                    aria-label={`View comment for ${row.task.name} on ${displayDate(date)}`}
                                    className="text-muted-foreground hover:text-foreground"
                                  >
                                    <MessageSquareText className="size-3.5" />
                                  </button>
                                </TooltipTrigger>
                                <TooltipContent>{entry.comment}</TooltipContent>
                              </Tooltip>
                            )}
                          </span>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </TableCell>
                    );
                  })}
                  <TableCell className="px-3 py-3 text-center font-medium">{formatMinutes(total)}</TableCell>
                  <TableCell className="px-4 py-3">{actions(row)}</TableCell>
                </TableRow>
              );
            })}
            <TableRow className="bg-muted/40 font-semibold">
              <TableCell className="sticky left-0 bg-muted/60 px-4 py-3">Day totals</TableCell>
              {dayTotals.map((total, index) => (
                <TableCell key={dates[index]} className="px-2 py-3 text-center">{formatMinutes(total)}</TableCell>
              ))}
              <TableCell className="px-3 py-3 text-center">
                {formatMinutes(dayTotals.reduce((sum, value) => sum + value, 0))}
              </TableCell>
              <TableCell />
            </TableRow>
            {showTimeOff && (
              <TableRow className="text-muted-foreground">
                <TableCell className="sticky left-0 bg-card px-4 py-3">Time off</TableCell>
                {dates.map((date) => (
                  <TableCell key={date} className="px-2 py-3 text-center">
                    {formatMinutes(daysByDate.get(date)?.timeOffMinutes ?? 0)}
                  </TableCell>
                ))}
                <TableCell className="px-3 py-3 text-center">
                  {formatMinutes(timesheet.totals.timeOffMinutes)}
                </TableCell>
                <TableCell />
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </TooltipProvider>
  );
}
