"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useMemo } from "react";
import { Button } from "@/components/ui/button";
import type { MyTeamSummary } from "@/hooks/directory/useMyTeam";
import { createMyTeamLookups, getMonthDates, getTeamCalendarMark, shiftMonth } from "@/lib/my-team";

const MARK_LABELS = {
  WORK_FROM_HOME: "Work from home",
  ON_DUTY: "On duty",
  PAID_LEAVE: "Paid leave",
  UNPAID_LEAVE: "Unpaid leave",
  ABSENT: "Leave due to no attendance",
  WEEKLY_OFF: "Weekly off",
  HOLIDAY: "Holiday",
} as const;

const MARK_CLASSES = {
  WORK_FROM_HOME: "my-team-mark--work-from-home",
  ON_DUTY: "my-team-mark--on-duty",
  PAID_LEAVE: "my-team-mark--paid-leave",
  UNPAID_LEAVE: "my-team-mark--unpaid-leave",
  ABSENT: "my-team-mark--absent",
  WEEKLY_OFF: "my-team-mark--weekly-off",
  HOLIDAY: "my-team-mark--holiday",
} as const;

function initials(member: MyTeamSummary["members"][number]) {
  return `${member.firstName.slice(0, 1)}${member.lastName.slice(0, 1)}`.toUpperCase();
}

function monthLabel(month: string) {
  const [year, value] = month.split("-").map(Number);
  return new Intl.DateTimeFormat("en", { month: "short", year: "numeric", timeZone: "UTC" })
    .format(new Date(Date.UTC(year, value - 1, 1)));
}

export default function TeamAttendanceCalendar({
  summary,
  month,
  onMonthChange,
}: {
  summary: MyTeamSummary;
  month: string;
  onMonthChange: (month: string) => void;
}) {
  const days = getMonthDates(month);
  const calendarColumns = `minmax(190px, 220px) repeat(${days.length}, minmax(27px, 1fr))`;
  const lookups = useMemo(() => createMyTeamLookups(summary), [summary]);
  const todayRows = new Map(summary.attendance.filter((row) => row.date === summary.today).map((row) => [row.employeeId, row]));
  const holidaysToday = new Set(summary.holidays.filter((holiday) => holiday.date === summary.today).map((holiday) => holiday.employeeId));
  const leavesToday = new Set(
    summary.approvedLeaves
      .filter((leave) => leave.fromDate <= summary.today && leave.toDate >= summary.today)
      .map((leave) => leave.employeeId),
  );

  return (
    <section aria-labelledby="team-calendar-heading" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="team-calendar-heading" className="text-base font-semibold">Team calendar</h2>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            aria-label="Previous month"
            disabled={month <= "1900-01"}
            onClick={() => onMonthChange(shiftMonth(month, -1))}
          >
            <ChevronLeft />
          </Button>
          <span className="min-w-20 text-center text-sm font-medium">{monthLabel(month)}</span>
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            aria-label="Next month"
            disabled={month >= "2100-12"}
            onClick={() => onMonthChange(shiftMonth(month, 1))}
          >
            <ChevronRight />
          </Button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-md border border-border bg-card">
        <div className="min-w-[1150px] px-3 py-3">
          <div className="grid items-center border-b border-border pb-2 text-[11px] text-muted-foreground" style={{ gridTemplateColumns: calendarColumns }}>
            <div className="sticky left-0 z-10 bg-card" aria-hidden="true" />
            {days.map((day) => (
              <div key={day.date} className="text-center" title={day.date}>
                <span className="block leading-4">{day.weekday}</span>
                <span className="block text-[10px] leading-4">{day.day}</span>
              </div>
            ))}
          </div>

          <div className="divide-y divide-border">
            {summary.members.map((member) => {
              const todayAttendance = todayRows.get(member.id);
              const isOnLeave = leavesToday.has(member.id) || todayAttendance?.status === "ON_LEAVE";
              const isHoliday = holidaysToday.has(member.id) || todayAttendance?.status === "HOLIDAY";
              const badge = isOnLeave ? "LEAVE" : isHoliday ? "HOLIDAY" : todayAttendance?.clockedIn ? "IN" : "OUT";

              return (
                <div key={member.id} className="grid min-h-11 items-center py-1" style={{ gridTemplateColumns: calendarColumns }}>
                  <div className="sticky left-0 z-10 flex min-w-0 items-center gap-2 bg-card pr-2">
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/15 text-[10px] font-semibold text-foreground">
                      {initials(member)}
                    </span>
                    <span className="truncate text-xs font-medium" title={member.fullName}>{member.fullName}</span>
                    <span className={`ml-auto rounded px-1 py-0.5 text-[9px] font-semibold ${badge === "LEAVE" ? "bg-chart-5/20 text-chart-5" : badge === "IN" ? "bg-success/15 text-success" : "bg-muted text-muted-foreground"}`}>
                      {badge}
                    </span>
                  </div>
                  {days.map((day) => {
                    const mark = getTeamCalendarMark(summary, member.id, day.date, day.weekdayIndex, lookups);
                    return (
                      <div key={day.date} className="flex justify-center">
                        {mark ? (
                          <span
                            className={`my-team-mark ${MARK_CLASSES[mark]}`}
                            title={`${member.fullName}: ${MARK_LABELS[mark]} — ${day.date}`}
                            aria-label={`${MARK_LABELS[mark]} on ${day.date}`}
                          >
                            {day.day}
                          </span>
                        ) : (
                          <span className={`text-[10px] ${day.date === summary.today ? "font-semibold text-primary" : "text-muted-foreground"}`}>
                            {day.day}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            })}
            {summary.members.length === 0 && (
              <p className="py-8 text-center text-sm text-muted-foreground">No members are assigned to your team.</p>
            )}
          </div>

          <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 border-t border-border pt-3">
            {Object.entries(MARK_LABELS).map(([mark, label]) => (
              <span key={mark} className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
                <span className={`my-team-legend-dot ${MARK_CLASSES[mark as keyof typeof MARK_CLASSES]}`} />
                {label}
              </span>
            ))}
            <span className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
              <span className="my-team-legend-dot bg-chart-2" />
              Someone on leave
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
