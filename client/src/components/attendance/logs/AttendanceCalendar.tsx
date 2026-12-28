"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useMyAttendanceLog } from "@/hooks/attendance/useAttendanceLog";
import type { LogDay } from "@/hooks/attendance/useAttendanceLog";
import { formatTime } from "@/lib/attendance";
import { getAttendanceCalendarDates, shiftAttendanceMonth } from "@/lib/attendance-calendar";
import { clockLabel } from "@/lib/attendance-log";
import { formatUserDate } from "@/lib/user-preferences";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function monthLabel(month: string) {
  return new Intl.DateTimeFormat("en", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${month}-01T12:00:00.000Z`));
}

function dayDetails(day: LogDay | undefined) {
  if (!day) return null;
  const status = day.attendance?.status;

  if (day.kind === "WEEKLY_OFF" || status === "WEEKEND") return "W-OFF";
  if (day.kind === "LEAVE" || status === "ON_LEAVE") return day.leave?.leaveType ?? "LEAVE";
  if (status === "HOLIDAY") return "HOLIDAY";
  if (status === "ABSENT") return "ABSENT";

  const shift = day.attendance?.shift;
  if (shift) return `${clockLabel(shift.startTime)} - ${clockLabel(shift.endTime)}`;

  const session = day.attendance?.sessions[0];
  if (session) {
    return `${formatTime(session.clockIn)} - ${session.clockOut ? formatTime(session.clockOut) : "In progress"}`;
  }

  return null;
}

function dayStatusClass(day: LogDay | undefined) {
  if (!day) return "";
  if (day.kind === "WEEKLY_OFF" || day.attendance?.status === "WEEKEND") {
    return "bg-accent text-accent-foreground";
  }
  if (day.kind === "LEAVE" || day.attendance?.status === "ON_LEAVE") {
    return "bg-secondary text-secondary-foreground";
  }
  if (day.attendance?.status === "HOLIDAY") {
    return "bg-muted text-muted-foreground";
  }
  if (day.attendance?.status === "ABSENT") {
    return "bg-destructive/10 text-destructive";
  }
  return "bg-primary/10 text-primary";
}

export function AttendanceCalendar({
  today,
  active,
}: {
  today: string;
  active: boolean;
}) {
  const [currentMonth, setCurrentMonth] = useState(today.slice(0, 7));
  const dates = getAttendanceCalendarDates(currentMonth);
  const { data: log, isLoading, isError, error } = useMyAttendanceLog(dates[0], dates[41], active);
  const logByDate = new Map((log ?? []).map((day) => [day.date, day]));

  return (
    <Card className="gap-0 overflow-hidden p-0">
      <div className="flex items-center gap-2 border-b border-border p-3">
        <Button
          type="button"
          size="sm"
          variant="outline"
          aria-label="Previous month"
          onClick={() => setCurrentMonth((month) => shiftAttendanceMonth(month, -1))}
        >
          <ChevronLeft aria-hidden="true" className="size-4" />
        </Button>
        <span className="min-w-20 text-sm font-medium">{monthLabel(currentMonth)}</span>
        <Button
          type="button"
          size="sm"
          variant="outline"
          aria-label="Next month"
          onClick={() => setCurrentMonth((month) => shiftAttendanceMonth(month, 1))}
        >
          <ChevronRight aria-hidden="true" className="size-4" />
        </Button>
      </div>

      {isError && (
        <p role="alert" className="border-b border-border px-4 py-3 text-sm text-destructive">
          {error instanceof Error ? error.message : "Could not load calendar attendance."}
        </p>
      )}
      {isLoading && <p role="status" className="border-b border-border px-4 py-3 text-sm text-muted-foreground">Loading calendar…</p>}

      <div className="overflow-x-auto">
        <div className="min-w-[760px]">
          <div className="grid grid-cols-7 border-b border-border bg-muted/70">
            {WEEKDAYS.map((weekday) => (
              <div key={weekday} className="px-3 py-2 text-xs font-medium uppercase text-muted-foreground">
                {weekday}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 border-l border-border">
            {dates.map((date) => {
              const day = logByDate.get(date);
              const inMonth = date.startsWith(currentMonth);
              const isToday = date === today;
              const details = dayDetails(day);

              return (
                <div
                  key={date}
                  aria-label={`${formatUserDate(date)}${details ? `, ${details}` : ""}`}
                  className={`flex min-h-24 flex-col justify-between border-b border-r border-border p-2.5 sm:min-h-28 ${
                    inMonth ? "bg-card" : "bg-muted/30 text-muted-foreground"
                  } ${isToday ? "ring-2 ring-inset ring-primary" : ""}`}
                >
                  <span className={`text-xs ${isToday ? "font-bold text-primary" : ""}`}>
                    {Number(date.slice(8, 10))}
                  </span>
                  <div className="flex min-h-7 flex-col items-start justify-end gap-1">
                    {details && (
                      <span className={`max-w-full truncate rounded px-1.5 py-0.5 text-[10px] leading-tight ${dayStatusClass(day)}`}>
                        {details}
                      </span>
                    )}
                    {day?.regularizationStatus && (
                      <span className="text-[10px] text-muted-foreground">
                        {day.regularizationStatus === "PENDING" ? "Pending request" : `Request ${day.regularizationStatus.toLowerCase()}`}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </Card>
  );
}
