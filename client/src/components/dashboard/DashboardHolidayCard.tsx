"use client";

import { useState } from "react";
import { ChevronLeft } from "lucide-react";
import { useMe } from "@/hooks/auth/useMe";
import { useLeaveCalendarDays, useMyLeaveCalendarGroup } from "@/hooks/leave/useLeave";
import { companyToday } from "@/lib/attendance";
import HolidayCalendarDialog from "@/components/leave/HolidayCalendarDialog";

function formatBannerDate(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day, 12));
  const weekday = new Intl.DateTimeFormat("en", { weekday: "short", timeZone: "UTC" }).format(date);
  const monthName = new Intl.DateTimeFormat("en", { month: "long", timeZone: "UTC" }).format(date);
  return `${weekday}, ${String(day).padStart(2, "0")} ${monthName}, ${year}`;
}

export default function DashboardHolidayCard() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const me = useMe();
  const today = companyToday();
  const year = Number(today.slice(0, 4));
  const calendarGroup = useMyLeaveCalendarGroup(Boolean(me.data?.employee));
  const group = calendarGroup.data ?? (me.data?.role === "SUPER_ADMIN" ? "PERMANENT" : undefined);
  const currentYear = useLeaveCalendarDays(year, group, Boolean(group));
  const nextYear = useLeaveCalendarDays(year + 1, group, Boolean(group));
  const upcoming = [...(currentYear.data ?? []), ...(nextYear.data ?? [])]
    .filter((day) => day.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date))[0];

  const isLoading = me.isLoading || calendarGroup.isLoading || currentYear.isLoading || nextYear.isLoading;
  const isError = me.isError ||
    (Boolean(me.data?.employee) && calendarGroup.isError) ||
    currentYear.isError ||
    nextYear.isError;
  const subtitle = isLoading
    ? "Loading holidays…"
    : isError
      ? "Holiday calendar unavailable"
      : upcoming
        ? formatBannerDate(upcoming.date)
        : group
          ? "No upcoming holidays"
          : "Calendar assignment unavailable";

  return (
    <>
      <section className="dashboard-holiday relative flex min-h-[122px] items-center overflow-hidden rounded-md px-4 py-3">
        <div className="relative z-10 w-full">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium">Holidays</p>
            <button
              type="button"
              onClick={() => setDialogOpen(true)}
              className="rounded-sm px-1 text-xs font-medium text-white underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              View All
            </button>
          </div>
          <div className="mt-1 flex items-start gap-2">
            <ChevronLeft aria-hidden="true" className="mt-1 size-4 shrink-0" />
            <div className="min-w-0">
              <h3 className="truncate text-2xl font-semibold leading-8">
                {upcoming?.name ?? (isLoading || isError ? "Upcoming" : "No holidays")}
              </h3>
              <p className="text-xs font-medium">{subtitle}</p>
            </div>
          </div>
        </div>

        <span aria-hidden="true" className="dashboard-holiday-confetti pointer-events-none absolute right-0 top-0 h-full w-32" />
        <svg
          aria-hidden="true"
          viewBox="0 0 100 90"
          className="dashboard-holiday-tree pointer-events-none absolute bottom-5 right-5 z-0 h-[78px] w-[74px] stroke-[1.4]"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M52 3 39 20h9L33 35h10L25 51h12L20 68h62L67 51h12L66 35h10L60 20h9L56 8" />
          <path d="M51 68v12m-9 0h18" />
          <circle cx="30" cy="12" r="1" fill="currentColor" stroke="none" />
          <circle cx="84" cy="19" r="1" fill="currentColor" stroke="none" />
          <circle cx="88" cy="48" r="1" fill="currentColor" stroke="none" />
          <circle cx="14" cy="38" r="1" fill="currentColor" stroke="none" />
        </svg>
        <svg aria-hidden="true" viewBox="0 0 420 24" preserveAspectRatio="none" className="dashboard-holiday-line pointer-events-none absolute inset-x-0 bottom-0 z-10 h-5 w-full">
          <path d="M0 16H300C326 16 333 3 353 3C375 3 382 19 420 15" fill="none" stroke="currentColor" strokeWidth="1.3" />
        </svg>
      </section>

      <HolidayCalendarDialog open={dialogOpen} onOpenChange={setDialogOpen} group={group} />
    </>
  );
}
