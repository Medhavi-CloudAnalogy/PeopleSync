import type { MyTeamSummary } from "@/hooks/directory/useMyTeam";

export type TeamCalendarMark =
  | "WORK_FROM_HOME"
  | "ON_DUTY"
  | "PAID_LEAVE"
  | "UNPAID_LEAVE"
  | "ABSENT"
  | "WEEKLY_OFF"
  | "HOLIDAY";

type AttendanceEntry = MyTeamSummary["attendance"][number];
type LeaveEntry = MyTeamSummary["approvedLeaves"][number];

export type MyTeamLookups = {
  attendanceFor: (employeeId: string, date: string) => AttendanceEntry | undefined;
  leaveFor: (employeeId: string, date: string) => LeaveEntry | undefined;
  isHoliday: (employeeId: string, date: string) => boolean;
};

export function createMyTeamLookups(summary: MyTeamSummary): MyTeamLookups {
  const attendance = new Map(
    summary.attendance.map((row) => [`${row.employeeId}:${row.date}`, row]),
  );
  const leaves = new Map<string, LeaveEntry[]>();
  for (const leave of summary.approvedLeaves) {
    const employeeLeaves = leaves.get(leave.employeeId) ?? [];
    employeeLeaves.push(leave);
    leaves.set(leave.employeeId, employeeLeaves);
  }
  const holidays = new Set(summary.holidays.map((holiday) => `${holiday.employeeId}:${holiday.date}`));

  return {
    attendanceFor: (employeeId, date) => attendance.get(`${employeeId}:${date}`),
    leaveFor: (employeeId, date) =>
      leaves.get(employeeId)?.find((leave) => leave.fromDate <= date && leave.toDate >= date),
    isHoliday: (employeeId, date) => holidays.has(`${employeeId}:${date}`),
  };
}

export function shiftMonth(month: string, amount: number) {
  const [year, value] = month.split("-").map(Number);
  const next = new Date(Date.UTC(year, value - 1 + amount, 1));
  return `${next.getUTCFullYear()}-${String(next.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function getMonthDates(month: string) {
  const [year, value] = month.split("-").map(Number);
  const days = new Date(Date.UTC(year, value, 0)).getUTCDate();
  return Array.from({ length: days }, (_, index) => {
    const date = new Date(Date.UTC(year, value - 1, index + 1));
    return {
      date: date.toISOString().slice(0, 10),
      day: index + 1,
      weekday: new Intl.DateTimeFormat("en", { weekday: "short", timeZone: "UTC" }).format(date),
      weekdayIndex: date.getUTCDay(),
    };
  });
}

export function getTeamLeave(
  summary: MyTeamSummary,
  employeeId: string,
  date: string,
  lookups = createMyTeamLookups(summary),
) {
  return lookups.leaveFor(employeeId, date);
}

export function getTeamAttendance(
  summary: MyTeamSummary,
  employeeId: string,
  date: string,
  lookups = createMyTeamLookups(summary),
) {
  return lookups.attendanceFor(employeeId, date);
}

export function isTeamHoliday(
  summary: MyTeamSummary,
  employeeId: string,
  date: string,
  lookups = createMyTeamLookups(summary),
) {
  return lookups.isHoliday(employeeId, date);
}

export function getTeamCalendarMark(
  summary: MyTeamSummary,
  employeeId: string,
  date: string,
  weekdayIndex: number,
  lookups = createMyTeamLookups(summary),
): TeamCalendarMark | undefined {
  const attendance = lookups.attendanceFor(employeeId, date);
  const leave = lookups.leaveFor(employeeId, date);

  if (attendance?.status === "HOLIDAY" || lookups.isHoliday(employeeId, date)) return "HOLIDAY";
  if (leave) return leave.isPaid ? "PAID_LEAVE" : "UNPAID_LEAVE";
  if (attendance?.status === "ON_LEAVE") return "PAID_LEAVE";
  if (attendance?.status === "ABSENT") return "ABSENT";
  if (attendance?.status === "WEEKEND") return "WEEKLY_OFF";
  if (attendance?.clockedIn) return attendance.remoteClockIn ? "WORK_FROM_HOME" : "ON_DUTY";
  if (weekdayIndex === 0 || weekdayIndex === 6) return "WEEKLY_OFF";
  return undefined;
}

export function getTodayLeaveMemberIds(summary: MyTeamSummary) {
  const leaveIds = new Set(
    summary.approvedLeaves
      .filter((leave) => leave.fromDate <= summary.today && leave.toDate >= summary.today)
      .map((leave) => leave.employeeId),
  );
  for (const attendance of summary.attendance) {
    if (attendance.date === summary.today && attendance.status === "ON_LEAVE") leaveIds.add(attendance.employeeId);
  }
  return leaveIds;
}

export function getTodayNotInMembers(
  summary: MyTeamSummary,
  leaveIds = getTodayLeaveMemberIds(summary),
  lookups = createMyTeamLookups(summary),
) {
  return getTodayExpectedMembers(summary, leaveIds, lookups).filter((member) =>
    !lookups.attendanceFor(member.id, summary.today)?.clockedIn,
  );
}

export function getTodayExpectedMembers(
  summary: MyTeamSummary,
  leaveIds = getTodayLeaveMemberIds(summary),
  lookups = createMyTeamLookups(summary),
) {
  const weekday = new Date(`${summary.today}T00:00:00.000Z`).getUTCDay();
  if (weekday === 0 || weekday === 6) return [];
  return summary.members.filter((member) => {
    const attendance = lookups.attendanceFor(member.id, summary.today);
    if (
      leaveIds.has(member.id) ||
      lookups.isHoliday(member.id, summary.today) ||
      attendance?.status === "HOLIDAY" ||
      attendance?.status === "WEEKEND"
    ) return false;
    return true;
  });
}

export function getTodayAttendanceCounts(summary: MyTeamSummary, lookups = createMyTeamLookups(summary)) {
  const todayRows = summary.members
    .map((member) => lookups.attendanceFor(member.id, summary.today))
    .filter((row): row is AttendanceEntry => Boolean(row?.clockedIn));
  return {
    onTime: todayRows.filter((row) => row.onTime === true).length,
    late: todayRows.filter((row) => row.onTime === false).length,
    remote: todayRows.filter((row) => row.remoteClockIn).length,
  };
}
