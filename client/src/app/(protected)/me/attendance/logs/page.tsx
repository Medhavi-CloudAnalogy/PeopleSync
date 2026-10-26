"use client";

import { useEffect, useState } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  CalendarDays,
  Check,
  ChevronDown,
  CircleAlert,
  CircleCheck,
  Clock3,
  Coffee,
  FileText,
  Info,
  MapPin,
  Pencil,
} from "lucide-react";
import RegularizeDialog, { type RegularizeTarget } from "@/components/attendance/RegularizeDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  useClockIn,
  useClockOut,
  useMyAttendanceToday,
  useWorkedTime,
} from "@/hooks/attendance/useAttendance";
import {
  useAttendanceStats,
  useMyAttendanceLog,
} from "@/hooks/attendance/useAttendanceLog";
import { companyToday, formatMinutes, formatTime } from "@/lib/attendance";

type Period = "LAST_WEEK" | "LAST_MONTH" | "LAST_30_DAYS" | "THIS_MONTH" | "CUSTOM_RANGE";

function clockLabel(hhmm: string) {
  const [h, m] = hhmm.split(":").map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return hhmm;
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

function shiftDate(date: string, days: number) {
  const value = new Date(`${date}T00:00:00.000Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}

function currentMonthStart(date: string) {
  return `${date.slice(0, 7)}-01`;
}

function periodRange(period: Period, today: string) {
  if (period === "LAST_MONTH") {
    const first = new Date(`${today.slice(0, 7)}-01T00:00:00.000Z`);
    first.setUTCDate(0);
    const from = `${first.getUTCFullYear()}-${String(first.getUTCMonth() + 1).padStart(2, "0")}-01`;
    return { from, to: first.toISOString().slice(0, 10) };
  }
  if (period === "THIS_MONTH") return { from: currentMonthStart(today), to: today };
  if (period === "LAST_WEEK") {
    const current = new Date(`${today}T00:00:00.000Z`);
    const daysSinceMonday = (current.getUTCDay() + 6) % 7;
    const thisMonday = shiftDate(today, -daysSinceMonday);
    return { from: shiftDate(thisMonday, -7), to: shiftDate(thisMonday, -1) };
  }
  return { from: shiftDate(today, -29), to: today };
}

function dateLabel(value: string, options: Intl.DateTimeFormatOptions = {}) {
  return new Intl.DateTimeFormat(undefined, {
    weekday: "short",
    day: "2-digit",
    month: "short",
    ...options,
  }).format(new Date(`${value}T12:00:00`));
}

function lateLabel(seconds: number) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = seconds % 60;
  if (hours > 0) return `${hours}:${String(minutes).padStart(2, "0")}:${String(remainingSeconds).padStart(2, "0")} late`;
  if (minutes > 0) return `${minutes}:${String(remainingSeconds).padStart(2, "0")} late`;
  return `${remainingSeconds}s late`;
}

function timeOfDay(iso: string) {
  const date = new Date(iso);
  return date.getHours() * 60 + date.getMinutes();
}

function shiftTimeOfDay(value: string) {
  const [hours, minutes] = value.split(":").map(Number);
  return hours * 60 + minutes;
}

function DigitalClock() {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    const update = () => setNow(new Date());
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <>
      <div className="inline-flex whitespace-nowrap items-baseline gap-2 rounded-md border border-primary/20 bg-background px-3 py-3 text-xl font-medium tabular-nums sm:px-5 sm:text-xl">
        {now
          ? new Intl.DateTimeFormat(undefined, {
              hour: "2-digit",
              minute: "2-digit",
              second: "2-digit",
              hour12: true,
            }).format(now)
          : "--:--:--"}
      </div>
      <p className="mt-3 text-sm font-medium">
        {now
          ? new Intl.DateTimeFormat(undefined, {
              weekday: "short",
              day: "2-digit",
              month: "short",
              year: "numeric",
            }).format(now)
          : " "}
      </p>
    </>
  );
}

function AttendanceVisual({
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

function ArrivalLabel({ attendance }: { attendance: NonNullable<ReturnType<typeof useMyAttendanceLog>["data"]>[number]["attendance"] }) {
  if (!attendance?.arrival) return <span className="text-muted-foreground">—</span>;
  if (attendance.arrival.onTime) {
    return <span className="inline-flex items-center gap-1 text-emerald-600"><Check className="size-4" />On time</span>;
  }
  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap text-amber-600">
      <CircleAlert className="size-4" />
      {lateLabel(attendance.arrival.lateSeconds)}
    </span>
  );
}

export default function AttendanceLogsPage() {
  const today = companyToday();
  const [statsPeriod, setStatsPeriod] = useState<Period>("LAST_WEEK");
  const [statsCustomRange, setStatsCustomRange] = useState(() => periodRange("LAST_30_DAYS", today));
  const [logPeriod, setLogPeriod] = useState<Period>("LAST_30_DAYS");
  const [openDate, setOpenDate] = useState<string | null>(null);
  const [regularizeTarget, setRegularizeTarget] = useState<RegularizeTarget | null>(null);

  // Close the open details popup when clicking anywhere outside it.
  useEffect(() => {
    if (!openDate) return;
    const close = (e: PointerEvent) => {
      if (!(e.target as Element).closest("[data-log-details]")) setOpenDate(null);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [openDate]);
  const [customRange, setCustomRange] = useState<{ from: string; to: string } | null>(null);
  const range = customRange ?? periodRange(logPeriod, today);
  const { data: log, isLoading, isError, error } = useMyAttendanceLog(range.from, range.to);
  const statsQuery = useAttendanceStats(
    statsPeriod,
    statsPeriod === "CUSTOM_RANGE" ? statsCustomRange : undefined,
  );
  const todayQuery = useMyAttendanceToday();
  const workedTime = useWorkedTime(todayQuery.data);
  const clockIn = useClockIn();
  const clockOut = useClockOut();
  const isClockedIn = workedTime.isClockedIn;
  const stats = statsQuery.data;

  const todayAttendance = todayQuery.data;
  const timelineWidth = todayAttendance?.shift
    ? Math.max(1, shiftTimeOfDay(todayAttendance.shift.endTime) - shiftTimeOfDay(todayAttendance.shift.startTime))
    : 9 * 60;
  const workedWidth = Math.min(100, workedTime.totalSeconds / 60 / timelineWidth * 100);

  function selectStatsPeriod(next: Period) {
    setStatsPeriod(next);
    if (next === "CUSTOM_RANGE") {
      setStatsCustomRange(periodRange("LAST_30_DAYS", today));
    }
  }

  function updateStatsRange(key: "from" | "to", value: string) {
    setStatsCustomRange((current) => ({ ...current, [key]: value }));
  }

  function selectLogPeriod(next: Period) {
    setCustomRange(null);
    setLogPeriod(next);
  }

  function handleClockToggle() {
    if (isClockedIn) clockOut.mutate();
    else clockIn.mutate();
  }

  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-6 px-4 py-5 sm:px-6 lg:px-8">
      {(clockIn.isError || clockOut.isError || todayQuery.isError) && (
        <p role="alert" className="rounded-md border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          {clockIn.error instanceof Error ? clockIn.error.message
            : clockOut.error instanceof Error ? clockOut.error.message
              : todayQuery.error instanceof Error ? todayQuery.error.message
                : "Could not update attendance."}
        </p>
      )}

      <div className="grid gap-5 xl:grid-cols-3">
        <section className="flex min-w-0 flex-col gap-3">
          <h1 className="text-xl font-medium tracking-tight">Attendance Stats</h1>
          <Card className="min-h-[250px] flex-1 gap-3 rounded-md border p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3">
              <label className="relative inline-flex items-center">
                <span className="sr-only">Stats period</span>
                <select
                  value={statsPeriod}
                  onChange={(event) => selectStatsPeriod(event.target.value as Period)}
                  className="h-9 appearance-none rounded-md border-0 bg-transparent pr-6 text-sm font-medium text-foreground outline-none"
                >
                  <option value="LAST_WEEK">Last Week</option>
                  <option value="LAST_MONTH">Last Month</option>
                  <option value="CUSTOM_RANGE">Custom Range</option>
                </select>
                <ChevronDown aria-hidden="true" className="pointer-events-none absolute right-1 size-4" />
              </label>
              <span title="Average hours and on-time arrival for the selected period">
                <Info aria-label="Attendance stats information" className="size-4 text-muted-foreground" />
              </span>
            </div>
            {statsPeriod === "CUSTOM_RANGE" && (
              <div className="flex flex-wrap gap-2">
                <Input
                  aria-label="Stats start date"
                  type="date"
                  value={statsCustomRange.from}
                  max={statsCustomRange.to}
                  onChange={(event) => updateStatsRange("from", event.target.value)}
                  className="w-auto"
                />
                <Input
                  aria-label="Stats end date"
                  type="date"
                  value={statsCustomRange.to}
                  min={statsCustomRange.from}
                  max={today}
                  onChange={(event) => updateStatsRange("to", event.target.value)}
                  className="w-auto"
                />
              </div>
            )}
            {statsQuery.isLoading && <p role="status" className="text-sm text-muted-foreground">Loading stats...</p>}
            {statsQuery.isError && <p role="alert" className="text-sm text-destructive">Could not load attendance stats.</p>}
            {stats && (
              <div className="mt-auto space-y-0">
                <div className="grid grid-cols-[minmax(112px,1fr)_0.8fr_1fr] items-center gap-2 border-b pb-3 text-xs uppercase tracking-wide text-muted-foreground">
                  <span />
                  <span>Avg hrs / day</span>
                  <span>On-time arrival</span>
                </div>
                {[
                  { title: "Me", value: stats.me, icon: "●" },
                  { title: "My Team", value: stats.team, icon: "◉" },
                ].map(({ title, value, icon }) => (
                  <div key={title} className="grid grid-cols-[minmax(112px,1fr)_0.8fr_1fr] items-center gap-2 border-b last:border-0 py-4">
                    <span className="flex items-center gap-2 font-medium">
                      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary/15 text-primary">{icon}</span>
                      {title}
                    </span>
                    <span className="text-xl font-medium">{formatMinutes(value.avgMinutesPerDay)}</span>
                    <span className="text-xl font-medium">{value.onTimePercent}%</span>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </section>

        <section className="flex min-w-0 flex-col gap-3">
          <h2 className="text-xl font-medium tracking-tight">Timings</h2>
          <Card className="min-h-[250px] flex-1 gap-4 rounded-md border p-4 sm:p-5">
            <div className="flex items-center gap-3" aria-label="Weekday">
              {["M", "T", "W", "T", "F", "S", "S"].map((day, index) => (
                <span
                  key={`${day}-${index}`}
                  className={`grid size-9 place-items-center rounded-full border text-xs ${index === (new Date(`${today}T12:00:00`).getDay() + 6) % 7 ? "border-cyan-500 bg-cyan-500 text-white" : "border-border text-muted-foreground"}`}
                >
                  {day}
                </span>
              ))}
            </div>
            <div className="mt-auto space-y-3">
              <p className="text-sm font-medium">
                {todayAttendance?.shift
                  ? `Today (${todayAttendance.shift.startTime} – ${todayAttendance.shift.endTime})`
                  : "Today’s shift is not available"}
              </p>
              <div className="flex h-4 overflow-hidden rounded-full bg-muted">
                <div className="h-full bg-cyan-500/80 transition-[width]" style={{ width: `${workedWidth}%` }} />
                {todayAttendance?.breakMinutes ? (
                  <div
                    className="h-full bg-muted-foreground/40"
                    style={{ width: `${Math.min(100 - workedWidth, todayAttendance.breakMinutes / timelineWidth * 100)}%` }}
                  />
                ) : null}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
                <span>Duration: {formatMinutes(Math.floor(workedTime.totalSeconds / 60))}</span>
                <span className="inline-flex items-center gap-1"><Coffee className="size-4" />{todayAttendance?.shift?.breakMinutes ?? 0} min</span>
              </div>
            </div>
          </Card>
        </section>

        <section className="flex min-w-0 flex-col gap-3">
          <h2 className="text-xl font-medium tracking-tight">Actions</h2>
          <Card className="min-h-[250px] flex-1 gap-3 rounded-md border p-4 sm:p-5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <DigitalClock />
              </div>
              <div className="flex shrink-0 flex-col items-end gap-3">
              <details className="group relative mt-1 shrink-0">
                <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-medium text-sky-500 hover:text-sky-400">
                  <FileText className="size-4" />
                  Attendance Policy
                </summary>
                <div className="absolute left-0 top-8 z-20 w-64 rounded-md border bg-popover p-4 text-sm text-popover-foreground shadow-lg">
                  {todayAttendance?.shift ? (
                    <dl className="space-y-2">
                      <div className="flex justify-between gap-3"><dt>Shift</dt><dd>{todayAttendance.shift.startTime}–{todayAttendance.shift.endTime}</dd></div>
                      <div className="flex justify-between gap-3"><dt>Break</dt><dd>{todayAttendance.shift.breakMinutes} min</dd></div>
                    </dl>
                  ) : <p>Attendance policy is configured by your HR team.</p>}
                </div>
              </details>
              <Button
                onClick={handleClockToggle}
                disabled={todayQuery.isLoading || clockIn.isPending || clockOut.isPending}
                className="w-fit"
                variant={isClockedIn ? "destructive" : "default"}
              >
                <Clock3 />
                {clockIn.isPending || clockOut.isPending ? "Saving..." : isClockedIn ? "Clock out" : "Clock in"}
              </Button>
              </div>
            </div>
          </Card>
        </section>
      </div>

      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold">Logs &amp; Requests</h2>
            <p className="mt-1 text-sm text-muted-foreground">Attendance Log</p>
          </div>
        </div>

        <Card className="gap-0 overflow-hidden p-0">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b p-4">
            <div className="inline-flex items-center gap-2 font-medium">
              <CalendarDays className="size-4 text-primary" />
              {customRange ? `${dateLabel(range.from)} – ${dateLabel(range.to)}` : logPeriod === "THIS_MONTH" ? "This Month" : logPeriod === "LAST_WEEK" ? "Last Week" : "Last 30 Days"}
            </div>
            <div className="flex rounded-md border p-1">
              {([
                ["LAST_30_DAYS", "30 Days"],
                ["THIS_MONTH", "This Month"],
                ["LAST_WEEK", "Last Week"],
              ] as const).map(([value, label]) => (
                <Button
                  key={value}
                  type="button"
                  size="sm"
                  variant={logPeriod === value && !customRange ? "default" : "ghost"}
                  onClick={() => selectLogPeriod(value)}
                >
                  {label}
                </Button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] border-collapse text-left text-sm">
              <thead className="bg-muted/70 text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-medium">Date</th>
                  <th className="w-[20%] px-4 py-3 font-medium">Attendance visual</th>
                  <th className="px-4 py-3 font-medium">Effective hours</th>
                  <th className="px-4 py-3 font-medium">Break taken</th>
                  <th className="px-4 py-3 font-medium">Gross hours</th>
                  <th className="px-4 py-3 font-medium">Arrival</th>
                  <th className="px-4 py-3 font-medium">Log</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {isLoading && (
                  <tr><td colSpan={7} className="px-4 py-10 text-center text-muted-foreground">Loading attendance logs...</td></tr>
                )}
                {isError && (
                  <tr><td colSpan={7} className="px-4 py-10 text-center text-destructive">{error instanceof Error ? error.message : "Could not load attendance logs."}</td></tr>
                )}
                {!isLoading && !isError && log?.length === 0 && (
                  <tr><td colSpan={7} className="px-4 py-10 text-center text-muted-foreground">No attendance records found for this date range.</td></tr>
                )}
                {!isLoading && !isError && log?.map((day, index) => {
                  const attendance = day.attendance;
                  const weeklyOff = day.kind === "WEEKLY_OFF";
                  const hasData = attendance || day.leave || day.regularizationStatus || day.date <= today;
                  return (
                    <tr
                      key={day.date}
                      className={`${weeklyOff ? "bg-muted/50" : ""} ${index % 2 === 0 ? "" : "bg-muted/15"}`}
                    >
                      <td className="whitespace-nowrap px-4 py-3">
                        <span className="font-medium">{dateLabel(day.date)}</span>
                        {weeklyOff && <Badge variant="secondary" className="ml-2">W-OFF</Badge>}
                        {day.kind === "LEAVE" && <Badge className="ml-2 bg-emerald-600 text-white">LEAVE</Badge>}
                        {day.kind === "NO_RECORD" && <Badge variant="outline" className="ml-2">NO RECORD</Badge>}
                      </td>
                      <td className="px-4 py-2">
                        {attendance?.sessions.length ? <AttendanceVisual sessions={attendance.sessions} />
                          : day.kind === "LEAVE" ? <span className="text-muted-foreground">{day.leave?.leaveType ?? "Approved leave"}{day.leave?.halfDay ? ` · ${day.leave.halfDay === "FIRST_HALF" ? "First half" : "Second half"}` : ""}</span>
                            : weeklyOff ? <span className="text-muted-foreground">Weekly off</span>
                              : day.kind === "NO_RECORD" ? <span className="text-muted-foreground">No attendance recorded</span>
                                : <span className="text-muted-foreground">—</span>}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        {attendance ? formatMinutes(attendance.effectiveMinutes) : "—"}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        {attendance ? formatMinutes(attendance.breakMinutes) : "—"}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        {attendance ? formatMinutes(attendance.grossMinutes) : "—"}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3"><ArrivalLabel attendance={attendance} /></td>
                      <td className="px-4 py-3">
                        {hasData ? (
                          <div className="group relative inline-block" data-log-details data-open={openDate === day.date}>
                            <button
                              type="button"
                              aria-expanded={openDate === day.date}
                              onClick={() => setOpenDate((d) => (d === day.date ? null : day.date))}
                              className="flex cursor-pointer items-center gap-1 text-muted-foreground hover:text-foreground"
                            >
                              <CircleCheck className="size-4 text-emerald-600" />
                              <span className="sr-only">Show log details</span>
                              <ChevronDown className={`size-4 transition-transform ${openDate === day.date ? "rotate-180" : ""}`} />
                            </button>
                            {openDate === day.date && (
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
                                  onClick={() => { setRegularizeTarget({ date: day.date, shift: attendance?.shift }); setOpenDate(null); }}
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
                                            <ArrowDownLeft className="size-4 text-green-600" />
                                            {formatTime(session.clockIn)}
                                          </span>
                                          <span className="inline-flex items-center gap-2">
                                            <ArrowUpRight className="size-4 text-red-500" />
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
                        ) : <span className="text-muted-foreground">—</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      </section>
      <RegularizeDialog target={regularizeTarget} onClose={() => setRegularizeTarget(null)} />
    </div>
  );
}
