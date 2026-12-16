"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import Image from "next/image";
import { useMe } from "@/hooks/auth/useMe";
import { useLeaveCalendarDays, useMyLeaveCalendarGroup } from "@/hooks/leave/useLeave";
import { companyToday } from "@/lib/attendance";
import { getHolidayArt } from "@/lib/holiday-art";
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
  const [selectedDate, setSelectedDate] = useState("");
  const me = useMe();
  const today = companyToday();
  const year = Number(today.slice(0, 4));
  const calendarGroup = useMyLeaveCalendarGroup(Boolean(me.data?.employee));
  const group = calendarGroup.data ?? (me.data?.role === "SUPER_ADMIN" ? "PERMANENT" : undefined);
  const previousYear = useLeaveCalendarDays(year - 1, group, Boolean(group));
  const currentYear = useLeaveCalendarDays(year, group, Boolean(group));
  const nextYear = useLeaveCalendarDays(year + 1, group, Boolean(group));
  const holidays = [
    ...(previousYear.data ?? []),
    ...(currentYear.data ?? []),
    ...(nextYear.data ?? []),
  ].sort((a, b) => a.date.localeCompare(b.date));
  const upcomingIndex = holidays.findIndex((day) => day.date >= today);
  const selectedIndex = holidays.findIndex((day) => day.date === selectedDate);
  const normalizedIndex = selectedIndex >= 0
    ? selectedIndex
    : upcomingIndex >= 0
      ? upcomingIndex
      : holidays.length - 1;
  const upcoming = holidays.length ? holidays[normalizedIndex] : undefined;

  const isLoading = me.isLoading || calendarGroup.isLoading || previousYear.isLoading || currentYear.isLoading || nextYear.isLoading;
  const isError = me.isError ||
    (Boolean(me.data?.employee) && calendarGroup.isError) ||
    previousYear.isError ||
    currentYear.isError ||
    nextYear.isError;
  const holidayArt = upcoming ? getHolidayArt(upcoming.name) : null;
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
      <section
        className="dashboard-holiday relative h-[90px] overflow-hidden rounded-md px-4 py-2.5"
        style={holidayArt ? {
          background: holidayArt.background,
          color: holidayArt.foreground,
          "--holiday-line": holidayArt.foreground,
        } as React.CSSProperties : undefined}
      >
        {holidayArt && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            <Image
              src={holidayArt.src}
              alt=""
              fill
              sizes="(max-width: 768px) 100vw, 540px"
              className="object-contain object-right"
              priority={false}
            />
          </div>
        )}
        <div className="relative z-10 flex h-full flex-col">
          <div className="flex items-start justify-between">
            <p className="text-sm font-medium">Holidays</p>
            <button
              type="button"
              onClick={() => setDialogOpen(true)}
              className="rounded-sm px-1 text-xs font-medium underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current"
            >
              View All
            </button>
          </div>
          <div className="mt-auto mb-0 flex min-w-0 items-center">
            <button
              type="button"
              aria-label="Previous holiday"
              disabled={!holidays.length || normalizedIndex === 0}
              onClick={() => setSelectedDate(holidays[Math.max(normalizedIndex - 1, 0)]?.date ?? "")}
              className="mr-3 size-8 shrink-0 rounded-full disabled:opacity-40"
            >
              <ChevronLeft aria-hidden="true" className="size-6" />
            </button>
            <button
              type="button"
              aria-label="Next holiday"
              disabled={!holidays.length || normalizedIndex === holidays.length - 1}
              onClick={() => setSelectedDate(holidays[Math.min(normalizedIndex + 1, holidays.length - 1)]?.date ?? "")}
              className="absolute bottom-3 right-4 size-8 shrink-0 rounded-full disabled:opacity-40"
            >
              <ChevronRight aria-hidden="true" className="size-6" />
            </button>
            <div className={`min-w-0 pr-10 ${holidayArt ? "max-w-[72%]" : ""}`}>
              <h3 className="truncate text-2xl font-semibold leading-[29px]">
                {upcoming?.name ?? (isLoading || isError ? "Upcoming" : "No holidays")}
              </h3>
              <p className="mt-0.5 text-xs font-medium">{subtitle}</p>
            </div>
          </div>
        </div>

        {!holidayArt && (
          <span aria-hidden="true" className="dashboard-holiday-confetti pointer-events-none absolute right-0 top-0 h-full w-32" />
        )}
      </section>

      <HolidayCalendarDialog open={dialogOpen} onOpenChange={setDialogOpen} group={group} />
    </>
  );
}
