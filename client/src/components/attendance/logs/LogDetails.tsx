import { ArrowDownLeft, ArrowUpRight, CircleCheck, ChevronDown, Pencil } from "lucide-react";
import type { RegularizeTarget } from "@/components/attendance/RegularizeDialog";
import type { LogDay } from "@/hooks/attendance/useAttendanceLog";
import { formatTime } from "@/lib/attendance";
import { clockLabel, dateLabel } from "@/lib/attendance-log";

// Trigger plus popup for one log row; the wrapper carries data-log-details so outside clicks can close it.
export function LogDetails({
  day,
  open,
  onToggle,
  onRegularize,
}: {
  day: LogDay;
  open: boolean;
  onToggle: () => void;
  onRegularize: (target: RegularizeTarget) => void;
}) {
  const attendance = day.attendance;
  return (
    <div className="group relative inline-block" data-log-details data-open={open}>
      <button
        type="button"
        aria-expanded={open}
        onClick={onToggle}
        className="flex cursor-pointer items-center gap-1 text-muted-foreground hover:text-foreground"
      >
        <CircleCheck className="size-4 text-success" />
        <span className="sr-only">Show log details</span>
        <ChevronDown className={`size-4 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="absolute right-0 top-full z-20 mt-2 w-60 max-w-[calc(100vw-2rem)] overflow-hidden rounded-md border bg-popover text-popover-foreground shadow-lg">
          <div className="bg-muted px-4 py-3">
            <p className="text-sm font-semibold">
              {attendance?.shift ? "Shift" : "Attendance"}{" "}
              <span className="ml-2 font-normal">({dateLabel(day.date, { day: "numeric", month: "short" })})</span>
            </p>
            {attendance?.shift && (
              <p className="mt-1 text-sm">{clockLabel(attendance.shift.startTime)} - {clockLabel(attendance.shift.endTime)}</p>
            )}
          </div>
          <div className="space-y-4 px-4 py-3">
            <button
              type="button"
              onClick={() => onRegularize({ date: day.date, shift: attendance?.shift })}
              className="flex items-center gap-2 text-sm font-medium text-sky-600 hover:underline dark:text-[#38bdf8]"
            >
              <Pencil className="size-4" />
              Regularize
            </button>
            {attendance?.sessions.length ? (
              <div>
                <p className="mb-2 text-sm font-semibold">Logs</p>
                <ul className="space-y-2">
                  {attendance.sessions.map((session) => (
                    <li key={session.id} className="flex items-center justify-between gap-3 text-sm">
                      <span className="inline-flex items-center gap-2">
                        <ArrowDownLeft className="size-4 text-success" />
                        {formatTime(session.clockIn)}
                      </span>
                      <span className="inline-flex items-center gap-2">
                        <ArrowUpRight className="size-4 text-destructive" />
                        {session.clockOut ? formatTime(session.clockOut) : "In progress"}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            {day.regularizationStatus && (
              <p className="text-xs text-muted-foreground">Regularization: {day.regularizationStatus.toLowerCase()}</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
