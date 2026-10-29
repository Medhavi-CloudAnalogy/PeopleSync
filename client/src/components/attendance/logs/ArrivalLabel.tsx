import { Check, CircleAlert } from "lucide-react";
import type { LogDay } from "@/hooks/attendance/useAttendanceLog";
import { lateLabel } from "@/lib/attendance-log";

export function ArrivalLabel({ attendance }: { attendance: LogDay["attendance"] }) {
  if (!attendance?.arrival) return <span className="text-muted-foreground">—</span>;
  if (attendance.arrival.onTime) {
    return <span className="inline-flex items-center gap-1 text-success"><Check className="size-4" />On time</span>;
  }
  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap text-warning">
      <CircleAlert className="size-4" />
      {lateLabel(attendance.arrival.lateSeconds)}
    </span>
  );
}
