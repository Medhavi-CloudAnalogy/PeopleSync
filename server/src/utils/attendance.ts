export type SessionLike = { clockIn: Date; clockOut: Date | null };
export type ShiftRules = { fullDayMinutes: number; halfDayMinutes: number };
export type DayStatus = "PRESENT" | "HALF_DAY" | "ABSENT";

/** The calendar date of `at` in the company's timezone, as a UTC-midnight Date
 *  (what a Postgres @db.Date column expects). 23:30 IST on the 7th stays the 7th. */
export function companyDate(at: Date, timeZone: string): Date {
  const ymd = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(at); // "2026-10-07"
  return new Date(`${ymd}T00:00:00.000Z`);
}

/** Whole minutes across CLOSED sessions only. An open session adds nothing
 *  until clock-out, so stored workMinutes never has a moving target. */
export function sumWorkMinutes(sessions: SessionLike[]): number {
  const ms = sessions.reduce(
    (total, s) =>
      s.clockOut ? total + Math.max(0, s.clockOut.getTime() - s.clockIn.getTime()) : total,
    0,
  );
  return Math.floor(ms / 60_000);
}

/** While clocked in the day counts as PRESENT; once closed, thresholds decide. */
export function deriveStatus(
  workMinutes: number,
  shift: ShiftRules,
  hasOpenSession: boolean,
): DayStatus {
  if (workMinutes >= shift.fullDayMinutes) return "PRESENT";
  if (workMinutes >= shift.halfDayMinutes) return "HALF_DAY";
  return hasOpenSession ? "PRESENT" : "ABSENT";
}