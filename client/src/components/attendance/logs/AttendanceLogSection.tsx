"use client";

import { useEffect, useState } from "react";
import { CalendarDays } from "lucide-react";
import type { RegularizeTarget } from "@/components/attendance/RegularizeDialog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useMyAttendanceLog } from "@/hooks/attendance/useAttendanceLog";
import { dateLabel, periodRange, type Period } from "@/lib/attendance-log";
import { AttendanceLogRow } from "./AttendanceLogRow";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const PERIODS = [
  ["LAST_30_DAYS", "30 Days"],
  ["THIS_MONTH", "This Month"],
  ["LAST_WEEK", "Last Week"],
] as const;
const PERIOD_TITLE: Record<string, string> = { THIS_MONTH: "This Month", LAST_WEEK: "Last Week" };

function MessageRow({ text, tone }: { text: string; tone?: "error" }) {
  return (
    <TableRow>
      <TableCell colSpan={7} className={`px-4 py-10 text-center ${tone === "error" ? "text-destructive" : "text-muted-foreground"}`}>
        {text}
      </TableCell>
    </TableRow>
  );
}

export function AttendanceLogSection({
  today,
  onRegularize,
}: {
  today: string;
  onRegularize: (target: RegularizeTarget) => void;
}) {
  const [period, setPeriod] = useState<Period>("LAST_30_DAYS");
  const [openDate, setOpenDate] = useState<string | null>(null);
  const range = periodRange(period, today);
  const { data: log, isLoading, isError, error } = useMyAttendanceLog(range.from, range.to);

  // Close the open details popup when clicking anywhere outside it.
  useEffect(() => {
    if (!openDate) return;
    const close = (e: PointerEvent) => {
      if (!(e.target as Element).closest("[data-log-details]")) setOpenDate(null);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [openDate]);

  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-xl font-semibold">Logs &amp; Requests</h2>
        <p className="mt-1 text-sm text-muted-foreground">Attendance Log</p>
      </div>

      <Card className="gap-0 overflow-hidden p-0">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b p-4">
          <div className="inline-flex items-center gap-2 font-medium">
            <CalendarDays className="size-4 text-primary" />
            {PERIOD_TITLE[period] ?? "Last 30 Days"}
            <span className="sr-only">{dateLabel(range.from)} – {dateLabel(range.to)}</span>
          </div>
          <div className="flex rounded-md border p-1">
            {PERIODS.map(([value, label]) => (
              <Button
                key={value}
                type="button"
                size="sm"
                variant={period === value ? "default" : "ghost"}
                onClick={() => setPeriod(value)}
              >
                {label}
              </Button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <Table containerClassName="overflow-visible rounded-none border-0 bg-transparent shadow-none" className="[&_td]:whitespace-normal w-full min-w-[980px] border-collapse text-left text-sm">
            <TableHeader className="bg-muted/70 text-xs uppercase tracking-wide text-muted-foreground">
              <TableRow>
                <TableHead className="px-4 py-3 font-medium">Date</TableHead>
                <TableHead className="w-[20%] px-4 py-3 font-medium">Attendance visual</TableHead>
                <TableHead className="px-4 py-3 font-medium">Effective hours</TableHead>
                <TableHead className="px-4 py-3 font-medium">Break taken</TableHead>
                <TableHead className="px-4 py-3 font-medium">Gross hours</TableHead>
                <TableHead className="px-4 py-3 font-medium">Arrival</TableHead>
                <TableHead className="px-4 py-3 font-medium">Log</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody className="divide-y divide-border">
              {isLoading && <MessageRow text="Loading attendance logs..." />}
              {isError && <MessageRow tone="error" text={error instanceof Error ? error.message : "Could not load attendance logs."} />}
              {!isLoading && !isError && log?.length === 0 && (
                <MessageRow text="No attendance records found for this date range." />
              )}
              {!isLoading && !isError && log?.map((day, index) => (
                <AttendanceLogRow
                  key={day.date}
                  day={day}
                  index={index}
                  today={today}
                  open={openDate === day.date}
                  onToggle={() => setOpenDate((d) => (d === day.date ? null : day.date))}
                  onRegularize={(target) => {
                    setOpenDate(null);
                    onRegularize(target);
                  }}
                />
              ))}
            </TableBody>
          </Table>
        </div>
      </Card>
    </section>
  );
}
