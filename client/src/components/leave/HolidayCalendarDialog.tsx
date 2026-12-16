"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { useLeaveCalendarDays, type LeaveCalendarGroup } from "@/hooks/leave/useLeave";
import { companyToday } from "@/lib/attendance";
import HolidayCalendarList from "./HolidayCalendarList";

export default function HolidayCalendarDialog({
  open,
  onOpenChange,
  group,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  group?: LeaveCalendarGroup;
}) {
  const [year, setYear] = useState(() => Number(companyToday().slice(0, 4)));
  const holidays = useLeaveCalendarDays(year, group, open && Boolean(group));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        overlayClassName="bg-black/70 backdrop-blur-[1px]"
        className="holiday-calendar-dialog flex h-[min(780px,calc(100dvh-16px))] max-h-[calc(100dvh-16px)] w-[calc(100vw-16px)] max-w-[640px] flex-col gap-0 overflow-hidden rounded-md border p-0 sm:max-w-[640px]"
      >
        <header className="flex shrink-0 items-center gap-4 px-5 pb-3 pt-5">
          <DialogTitle className="holiday-calendar-text text-base font-semibold">Holidays</DialogTitle>
          <div className="flex items-center gap-1">
            <Button
              type="button"
              size="icon-sm"
              variant="ghost"
              aria-label="Previous year"
              disabled={year <= 2000}
              onClick={() => setYear((value) => value - 1)}
              className="holiday-calendar-muted hover:text-white"
            >
              <ChevronLeft />
            </Button>
            <span className="holiday-calendar-text min-w-10 text-center text-sm font-medium">{year}</span>
            <Button
              type="button"
              size="icon-sm"
              variant="ghost"
              aria-label="Next year"
              disabled={year >= 2100}
              onClick={() => setYear((value) => value + 1)}
              className="holiday-calendar-muted hover:text-white"
            >
              <ChevronRight />
            </Button>
          </div>
          <DialogDescription className="sr-only">
            Company holidays for {year}. Use the arrows to change year.
          </DialogDescription>
          <DialogClose asChild>
            <Button
              type="button"
              size="icon-sm"
              variant="ghost"
              aria-label="Close holiday calendar"
              className="holiday-calendar-muted ml-auto hover:text-white"
            >
              <X />
            </Button>
          </DialogClose>
        </header>

        <div className="holiday-calendar-scroll min-h-0 flex-1 overflow-y-auto px-5 pb-5">
          {!group && <p className="holiday-calendar-muted py-8 text-center text-sm">No calendar is assigned to this account.</p>}
          {group && holidays.isLoading && (
            <p className="holiday-calendar-muted py-8 text-center text-sm">Loading holidays...</p>
          )}
          {group && holidays.isError && (
            <p role="alert" className="py-8 text-center text-sm text-destructive">Could not load holidays.</p>
          )}
          {group && holidays.data && <HolidayCalendarList days={holidays.data} />}
        </div>
      </DialogContent>
    </Dialog>
  );
}
