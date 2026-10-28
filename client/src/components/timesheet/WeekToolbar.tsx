import { CalendarDays, ChevronLeft, ChevronRight, TimerReset } from "lucide-react";
import { addDays } from "@/lib/timesheet";
import { buttonClass, displayDate } from "./timesheet-utils";

export function WeekToolbar({
  weekStart,
  onChangeWeek,
  onSelectWeek,
  onCopyLastWeek,
  copyDisabled,
}: {
  weekStart: string;
  onChangeWeek: (offset: number) => void;
  onSelectWeek: (date: string) => void;
  onCopyLastWeek: () => void;
  copyDisabled: boolean;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
      <div className="flex items-center gap-2">
        <button type="button" aria-label="Previous week" className={buttonClass} onClick={() => onChangeWeek(-1)}>
          <ChevronLeft className="size-4" />
        </button>
        <span className="min-w-36 text-center text-sm font-medium">
          {displayDate(weekStart)} - {displayDate(addDays(weekStart, 6), { day: "2-digit", month: "short", year: "numeric" })}
        </span>
        <button type="button" aria-label="Next week" className={buttonClass} onClick={() => onChangeWeek(1)}>
          <ChevronRight className="size-4" />
        </button>
        <button
          type="button"
          aria-label="Choose week"
          className={buttonClass}
          onClick={() => {
            const picker = document.getElementById("timesheet-week-picker") as HTMLInputElement | null;
            picker?.showPicker?.();
            picker?.focus();
          }}
        >
          <CalendarDays className="size-4" />
        </button>
        <input
          id="timesheet-week-picker"
          type="date"
          aria-label="Choose a date in the week"
          className="sr-only"
          value={weekStart}
          onChange={(event) => onSelectWeek(event.target.value)}
        />
      </div>
      <button type="button" className={buttonClass} onClick={onCopyLastWeek} disabled={copyDisabled}>
        <TimerReset className="size-4" />
        Copy last week hours
      </button>
    </div>
  );
}
