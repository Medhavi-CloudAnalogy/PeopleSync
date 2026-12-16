"use client";

import Image from "next/image";
import type { LeaveCalendarDay } from "@/hooks/leave/useLeave";
import { Button } from "@/components/ui/button";
import { getHolidayArt } from "@/lib/holiday-art";

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export function LeaveCalendarMonths({
  year,
  days,
  editable = false,
  onEdit,
  onDelete,
}: {
  year: number;
  days: LeaveCalendarDay[];
  editable?: boolean;
  onEdit?: (day: LeaveCalendarDay) => void;
  onDelete?: (day: LeaveCalendarDay) => void;
}) {
  const grouped = Array.from({ length: 12 }, () => [] as LeaveCalendarDay[]);
  for (const day of days) {
    const month = Number(day.date.slice(5, 7)) - 1;
    if (month >= 0 && month < 12) grouped[month].push(day);
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {MONTHS.map((month, index) => (
        <section key={month} className="rounded-lg border border-border bg-card p-4">
          <h2 className="font-semibold">{month} {year}</h2>
          {grouped[index].length ? (
            <ul className="mt-3 divide-y divide-border">
              {grouped[index].map((day) => {
                const holidayArt = getHolidayArt(day.name);
                return (
                  <li key={day.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        {holidayArt && (
                          <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-md border border-border/60">
                            <Image
                              src={holidayArt.src}
                              alt=""
                              fill
                              sizes="36px"
                              className="object-cover"
                            />
                          </div>
                        )}
                        <div>
                          <time dateTime={day.date} className="font-medium">
                            {new Date(`${day.date}T00:00:00`).toLocaleDateString(undefined, {
                              weekday: "short",
                              day: "numeric",
                              month: "short",
                            })}
                          </time>
                          <span className="ml-2 break-words text-muted-foreground">{day.name}</span>
                        </div>
                      </div>
                    </div>
                    {editable && (
                      <div className="flex shrink-0 gap-1">
                        <Button type="button" size="sm" variant="ghost" onClick={() => onEdit?.(day)}>Edit</Button>
                        <Button type="button" size="sm" variant="ghost" className="text-destructive" onClick={() => onDelete?.(day)}>Remove</Button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-muted-foreground">No calendar entries</p>
          )}
        </section>
      ))}
    </div>
  );
}
