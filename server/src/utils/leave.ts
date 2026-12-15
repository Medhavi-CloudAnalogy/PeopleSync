export function parseDate(value: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) throw new RangeError("Date must use YYYY-MM-DD");

  const [, year, month, day] = match;
  const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
  if (
    date.getUTCFullYear() !== Number(year) ||
    date.getUTCMonth() !== Number(month) - 1 ||
    date.getUTCDate() !== Number(day)
  ) {
    throw new RangeError("Invalid calendar date");
  }
  return date;
}

export function weekdaysBetween(from: Date, to: Date, nonWorkingDates?: ReadonlySet<number>): Date[] {
  const dates: Date[] = [];
  const current = new Date(from);

  while (current <= to) {
    const day = current.getUTCDay();
    if (day !== 0 && day !== 6 && !nonWorkingDates?.has(current.getTime())) dates.push(new Date(current));
    current.setUTCDate(current.getUTCDate() + 1);
  }

  return dates;
}

export function countLeaveDays(
  from: Date,
  to: Date,
  halfDay?: string | null,
  nonWorkingDates?: ReadonlySet<number>,
): number {
  if (halfDay) {
    const day = from.getUTCDay();
    return day === 0 || day === 6 || nonWorkingDates?.has(from.getTime()) ? 0 : 0.5;
  }
  return weekdaysBetween(from, to, nonWorkingDates).length;
}

const DAY_MS = 86_400_000;
const round2 = (n: number) => Math.round(n * 100) / 100;

export type LeaveAccrual = "UPFRONT" | "MONTHLY";
export type LeaveSpan = { fromDate: Date; toDate: Date; halfDay: string | null };

/** Whole days from `from` to `date` (negative when `date` is earlier). Both are UTC-midnight dates. */
export const daysUntil = (date: Date, from: Date): number =>
  Math.round((date.getTime() - from.getTime()) / DAY_MS);

/** True when two requests share a working day. A first-half and a second-half request on the same day do not clash. */
export function leaveOverlaps(a: LeaveSpan, b: LeaveSpan, nonWorkingDates?: ReadonlySet<number>): boolean {
  const aDays = new Set(weekdaysBetween(a.fromDate, a.toDate, nonWorkingDates).map((d) => d.getTime()));
  const shared = weekdaysBetween(b.fromDate, b.toDate, nonWorkingDates).some((d) => aDays.has(d.getTime()));
  if (!shared) return false;
  return !(a.halfDay && b.halfDay && a.halfDay !== b.halfDay);
}

/** Days credited so far this leave year. Monthly accrual credits 1/12 at the start of each month. */
export function accruedSoFar(allocated: number, accrual: LeaveAccrual, year: number, today: Date): number {
  if (accrual === "UPFRONT") return round2(allocated);
  const thisYear = today.getUTCFullYear();
  const months = year < thisYear ? 12 : year > thisYear ? 0 : today.getUTCMonth() + 1;
  return round2((allocated * months) / 12);
}

export type BalanceFigures = { allocated: number; carriedOver: number; used: number; pending: number };

/** Days the employee can still book right now. */
export function availableDays(f: BalanceFigures, accrual: LeaveAccrual, year: number, today: Date): number {
  return round2(accruedSoFar(f.allocated, accrual, year, today) + f.carriedOver - f.used - f.pending);
}

/** What moves into next year: the unused closing balance, capped by `max` (null = no cap). */
export function carryOver(closing: number, max: number | null): number {
  return Math.max(0, max === null ? closing : Math.min(max, closing));
}
