import { Badge } from "@/components/ui/badge";
import type { RegularizeTarget } from "@/components/attendance/RegularizeDialog";
import type { LogDay } from "@/hooks/attendance/useAttendanceLog";
import { formatMinutes } from "@/lib/attendance";
import { dateLabel } from "@/lib/attendance-log";
import { ArrivalLabel } from "./ArrivalLabel";
import { AttendanceVisual } from "./AttendanceVisual";
import { LogDetails } from "./LogDetails";
import { TableCell, TableRow } from "@/components/ui/table";

const muted = (text: string) => <span className="text-muted-foreground">{text}</span>;

function VisualCell({ day }: { day: LogDay }) {
  if (day.attendance?.sessions.length) return <AttendanceVisual sessions={day.attendance.sessions} />;
  if (day.kind === "LEAVE") {
    const half = day.leave?.halfDay ? ` · ${day.leave.halfDay === "FIRST_HALF" ? "First half" : "Second half"}` : "";
    return muted(`${day.leave?.leaveType ?? "Approved leave"}${half}`);
  }
  if (day.kind === "WEEKLY_OFF") return muted("Weekly off");
  if (day.kind === "NO_RECORD") return muted("No attendance recorded");
  return muted("—");
}

export function AttendanceLogRow({
  day,
  index,
  today,
  open,
  onToggle,
  onRegularize,
}: {
  day: LogDay;
  index: number;
  today: string;
  open: boolean;
  onToggle: () => void;
  onRegularize: (target: RegularizeTarget) => void;
}) {
  const attendance = day.attendance;
  const weeklyOff = day.kind === "WEEKLY_OFF";
  const hasData = attendance || day.leave || day.regularizationStatus || day.date <= today;
  const minutes = (value: number | undefined) => (attendance && value !== undefined ? formatMinutes(value) : "—");

  return (
    <TableRow className={`${weeklyOff ? "bg-muted/50" : ""} ${index % 2 === 0 ? "" : "bg-muted/15"}`}>
      <TableCell className="whitespace-nowrap px-4 py-3">
        <span className="font-medium">{dateLabel(day.date)}</span>
        {weeklyOff && <Badge variant="secondary" className="ml-2">W-OFF</Badge>}
        {day.kind === "LEAVE" && <Badge className="ml-2 bg-success text-success-foreground">LEAVE</Badge>}
        {day.kind === "NO_RECORD" && <Badge variant="outline" className="ml-2">NO RECORD</Badge>}
      </TableCell>
      <TableCell className="px-4 py-2"><VisualCell day={day} /></TableCell>
      <TableCell className="whitespace-nowrap px-4 py-3">{minutes(attendance?.effectiveMinutes)}</TableCell>
      <TableCell className="whitespace-nowrap px-4 py-3">{minutes(attendance?.breakMinutes)}</TableCell>
      <TableCell className="whitespace-nowrap px-4 py-3">{minutes(attendance?.grossMinutes)}</TableCell>
      <TableCell className="whitespace-nowrap px-4 py-3"><ArrivalLabel attendance={attendance} /></TableCell>
      <TableCell className="px-4 py-3">
        {hasData ? <LogDetails day={day} open={open} onToggle={onToggle} onRegularize={onRegularize} /> : muted("—")}
      </TableCell>
    </TableRow>
  );
}
