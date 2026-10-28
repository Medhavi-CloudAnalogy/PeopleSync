import { Clock3, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { useMyAttendanceToday } from "@/hooks/attendance/useAttendance";
import { DigitalClock } from "./DigitalClock";

type Today = ReturnType<typeof useMyAttendanceToday>["data"];

export function ActionsCard({
  attendance,
  isClockedIn,
  loading,
  saving,
  onToggle,
}: {
  attendance: Today;
  isClockedIn: boolean;
  loading: boolean;
  saving: boolean;
  onToggle: () => void;
}) {
  return (
    <section className="flex min-w-0 flex-col gap-3">
      <h2 className="text-xl font-medium tracking-tight">Actions</h2>
      <Card className="min-h-[250px] flex-1 gap-3 rounded-md border p-4 sm:p-5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <DigitalClock />
          </div>
          <div className="flex shrink-0 flex-col items-end gap-3">
            <details className="group relative mt-1 shrink-0">
              <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-medium text-primary hover:text-primary/80">
                <FileText className="size-4" />
                Attendance Policy
              </summary>
              <div className="absolute left-0 top-8 z-20 w-64 rounded-md border bg-popover p-4 text-sm text-popover-foreground shadow-lg">
                {attendance?.shift ? (
                  <dl className="space-y-2">
                    <div className="flex justify-between gap-3"><dt>Shift</dt><dd>{attendance.shift.startTime}–{attendance.shift.endTime}</dd></div>
                    <div className="flex justify-between gap-3"><dt>Break</dt><dd>{attendance.shift.breakMinutes} min</dd></div>
                  </dl>
                ) : <p>Attendance policy is configured by your HR team.</p>}
              </div>
            </details>
            <Button
              onClick={onToggle}
              disabled={loading || saving}
              className="w-fit"
              variant={isClockedIn ? "destructive" : "default"}
            >
              <Clock3 />
              {saving ? "Saving..." : isClockedIn ? "Clock out" : "Clock in"}
            </Button>
          </div>
        </div>
      </Card>
    </section>
  );
}
