import { Coffee } from "lucide-react";
import { Card } from "@/components/ui/card";
import type { useMyAttendanceToday } from "@/hooks/attendance/useAttendance";
import { formatMinutes } from "@/lib/attendance";
import { shiftTimeOfDay } from "@/lib/attendance-log";

type Today = ReturnType<typeof useMyAttendanceToday>["data"];

export function TimingsCard({ today, attendance, totalSeconds }: { today: string; attendance: Today; totalSeconds: number }) {
  const timelineWidth = attendance?.shift
    ? Math.max(1, shiftTimeOfDay(attendance.shift.endTime) - shiftTimeOfDay(attendance.shift.startTime))
    : 9 * 60;
  const workedWidth = Math.min(100, totalSeconds / 60 / timelineWidth * 100);
  const todayIndex = (new Date(`${today}T12:00:00`).getDay() + 6) % 7;

  return (
    <section className="flex min-w-0 flex-col gap-3">
      <h2 className="text-xl font-medium tracking-tight">Timings</h2>
      <Card className="min-h-[250px] flex-1 gap-4 rounded-md border p-4 sm:p-5">
        <div className="flex items-center gap-3" aria-label="Weekday">
          {["M", "T", "W", "T", "F", "S", "S"].map((day, index) => (
            <span
              key={`${day}-${index}`}
              className={`grid size-9 place-items-center rounded-full border text-xs ${index === todayIndex ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground"}`}
            >
              {day}
            </span>
          ))}
        </div>
        <div className="mt-auto space-y-3">
          <p className="text-sm font-medium">
            {attendance?.shift
              ? `Today (${attendance.shift.startTime} – ${attendance.shift.endTime})`
              : "Today’s shift is not available"}
          </p>
          <div className="flex h-4 overflow-hidden rounded-full bg-muted">
            <div className="h-full bg-cyan-500/80 transition-[width]" style={{ width: `${workedWidth}%` }} />
            {attendance?.breakMinutes ? (
              <div
                className="h-full bg-muted-foreground/40"
                style={{ width: `${Math.min(100 - workedWidth, attendance.breakMinutes / timelineWidth * 100)}%` }}
              />
            ) : null}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
            <span>Duration: {formatMinutes(Math.floor(totalSeconds / 60))}</span>
            <span className="inline-flex items-center gap-1"><Coffee className="size-4" />{attendance?.shift?.breakMinutes ?? 0} min</span>
          </div>
        </div>
      </Card>
    </section>
  );
}
