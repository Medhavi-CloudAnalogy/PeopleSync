export type TaskKind = "BILLABLE" | "NON_BILLABLE" | "LEARNING";
export type EntryStatus = "DRAFT" | "SUBMITTED" | "APPROVED" | "REJECTED";
export type TimesheetStatus = "EMPTY" | "DRAFT" | "SUBMITTED" | "PARTIALLY_APPROVED" | "APPROVED" | "REJECTED";

export interface EmployeeRef { id: string; employeeCode?: string; firstName: string; lastName?: string }
export interface TaskRef {
  id: string; code: string; name: string; kind: TaskKind;
  project: { id: string; code: string; name: string; clientName: string | null };
}
export interface TimesheetEntry {
  id: string; date: string; minutes: number; comment: string | null; status: EntryStatus;
  reviewNote: string | null; reviewedAt: string | null; reviewedBy: EmployeeRef | null;
}
export interface TimesheetRow { task: TaskRef; entries: TimesheetEntry[]; canReview: boolean }
export interface TimesheetDay { date: string; isWeeklyOff: boolean; minutes: number; timeOffMinutes: number }
export interface TimesheetTotals {
  expectedMinutes: number; loggedMinutes: number; billableMinutes: number;
  nonBillableMinutes: number; timeOffMinutes: number;
}
export interface Timesheet {
  weekStart: string; weekEnd: string; status: TimesheetStatus;
  days: TimesheetDay[]; rows: TimesheetRow[]; totals: TimesheetTotals;
}
export interface TimesheetApproval {
  weekStart: string; totalMinutes: number; employee: EmployeeRef; task: TaskRef; entries: TimesheetEntry[];
}
export interface TeamTimesheetRow {
  employee: EmployeeRef;
  status: TimesheetStatus;
  loggedMinutes: number;
  expectedMinutes: number;
  pendingCount: number;
}
export interface TeamTimesheetPage {
  items: TeamTimesheetRow[];
  total: number;
  page: number;
  pageSize: number;
}

// dates are plain YYYY-MM-DD strings handled in UTC, so the browser's timezone never shifts a day
export const parseDate = (s: string) => new Date(`${s}T00:00:00.000Z`);
export const toISODate = (d: Date) => d.toISOString().slice(0, 10);
export const addDays = (s: string, n: number) => toISODate(new Date(parseDate(s).getTime() + n * 86_400_000));

// the Monday of the week containing a date (today's local date when omitted)
export const mondayOf = (date?: string) => {
  const now = new Date();
  const d = date ? parseDate(date) : new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  return toISODate(new Date(d.getTime() - ((d.getUTCDay() + 6) % 7) * 86_400_000));
};
export const weekDates = (weekStart: string) => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

// 480 -> "8:00"
export const formatMinutes = (m: number) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`;

// accepts "8", "8.5" and "8:30", returns minutes, or null when it isn't a valid time
export const parseDuration = (input: string) => {
  const t = input.trim();
  if (!t) return 0;
  const hm = /^(\d{1,2}):([0-5]\d)$/.exec(t);
  if (hm) return Number(hm[1]) * 60 + Number(hm[2]);
  if (/^\d{1,2}(\.\d{1,2})?$/.test(t)) return Math.round(Number(t) * 60);
  return null;
};
export const displayDate = (value: string, options?: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en", options ?? { day: "2-digit", month: "short" }).format(
    new Date(`${value}T00:00:00.000Z`),
  );

