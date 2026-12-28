"use client";

import type { LeaveCalendarDay } from "@/hooks/leave/useLeave";
import { companyToday } from "@/lib/attendance";

const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const MONTH_ACCENTS = [
  "var(--chart-2)", "var(--chart-3)", "var(--chart-5)", "var(--chart-1)",
  "var(--chart-3)", "var(--chart-4)", "var(--chart-1)", "var(--chart-2)",
  "var(--chart-1)", "var(--chart-4)", "var(--chart-5)", "var(--chart-2)",
];

function weekday(date: string) {
  return new Intl.DateTimeFormat("en", { weekday: "long", timeZone: "UTC" })
    .format(new Date(`${date}T12:00:00.000Z`));
}

export default function HolidayCalendarList({ days }: { days: LeaveCalendarDay[] }) {
  if (days.length === 0) {
    return <p className="holiday-calendar-muted py-8 text-center text-sm">No holidays are set for this year.</p>;
  }

  const sorted = [...days].sort((a, b) => a.date.localeCompare(b.date));
  const today = companyToday();
  const midpoint = Math.ceil(sorted.length / 2);
  const columns = [sorted.slice(0, midpoint), sorted.slice(midpoint)];

  return (
    <div className="grid gap-x-8 md:grid-cols-2">
      {columns.map((column, columnIndex) => (
        <ul key={columnIndex} className="space-y-3">
          {column.map((day) => {
            const month = Number(day.date.slice(5, 7)) - 1;
            const dayOfMonth = day.date.slice(8, 10);
            const isPastHoliday = day.date < today;
            return (
              <li key={day.id} className={`flex min-h-[54px] items-center gap-4 ${isPastHoliday ? "opacity-50" : ""}`}>
                <div
                  className="holiday-calendar-date grid h-[52px] w-[60px] shrink-0 grid-rows-[20px_1fr] overflow-hidden rounded-sm border text-center"
                  style={{ "--holiday-month-accent": MONTH_ACCENTS[month] } as React.CSSProperties}
                  aria-label={`${MONTHS[month]} ${dayOfMonth}`}
                >
                  <span className="holiday-calendar-month flex items-center justify-center text-[10px] font-semibold">
                    {MONTHS[month]}
                  </span>
                  <span className="flex items-center justify-center text-lg font-semibold leading-none">
                    {dayOfMonth}
                  </span>
                </div>
                <div className="min-w-0">
                  <p className="holiday-calendar-text text-sm font-medium leading-5">{day.name}</p>
                  <p className="holiday-calendar-muted mt-0.5 text-xs">{weekday(day.date)}</p>
                </div>
              </li>
            );
          })}
        </ul>
      ))}
    </div>
  );
}
