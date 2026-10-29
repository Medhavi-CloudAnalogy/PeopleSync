import { MapPin } from "lucide-react";
import { timeOfDay } from "@/lib/attendance-log";

export function AttendanceVisual({
  sessions,
}: {
  sessions: { clockIn: string; clockOut: string | null; source: string }[];
}) {
  const first = sessions[0];
  const last = sessions[sessions.length - 1];
  const start = first ? timeOfDay(first.clockIn) : 9 * 60;
  const end = last?.clockOut ? timeOfDay(last.clockOut) : Math.max(start + 15, timeOfDay(new Date().toISOString()));
  const dayStart = 8 * 60;
  const dayLength = 12 * 60;
  const left = (start - dayStart) / dayLength * 100;

  return (
    <div
      aria-label={sessions.length ? `${sessions.length} attendance session${sessions.length === 1 ? "" : "s"}` : "No attendance sessions"}
      className="relative h-8 min-w-[180px] overflow-hidden"
    >
      <div className="absolute inset-x-0 top-3 h-3 rounded-sm opacity-30 [background-image:repeating-linear-gradient(90deg,var(--border)_0,var(--border)_1px,transparent_1px,transparent_11px)]" />
      {sessions.map((session, index) => {
        const sessionStart = timeOfDay(session.clockIn);
        const sessionEnd = session.clockOut ? timeOfDay(session.clockOut) : end;
        const segmentLeft = Math.max(0, (sessionStart - dayStart) / dayLength * 100);
        const segmentWidth = Math.max(2, Math.min(100 - segmentLeft, (sessionEnd - sessionStart) / dayLength * 100));
        return (
          <span
            key={`${session.clockIn}-${index}`}
            className="absolute top-3 h-3 rounded-full bg-cyan-500/80"
            style={{ left: `${segmentLeft}%`, width: `${segmentWidth}%` }}
          />
        );
      })}
      {sessions.length > 0 && left < 100 && (
        <span
          aria-hidden="true"
          className="absolute top-[25px] size-0 border-x-[5px] border-t-[6px] border-x-transparent border-t-cyan-500/50"
          style={{ left: `${Math.max(0, Math.min(98, left))}%` }}
        />
      )}
      {sessions.some((session) => session.source === "REMOTE_LOGIN") && (
        <MapPin aria-label="Remote session" className="absolute right-1 top-1 size-4 text-muted-foreground" />
      )}
    </div>
  );
}
