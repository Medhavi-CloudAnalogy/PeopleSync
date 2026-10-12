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

export function weekdaysBetween(from: Date, to: Date): Date[] {
  const dates: Date[] = [];
  const current = new Date(from);

  while (current <= to) {
    const day = current.getUTCDay();
    if (day !== 0 && day !== 6) dates.push(new Date(current));
    current.setUTCDate(current.getUTCDate() + 1);
  }

  return dates;
}

export function countLeaveDays(from: Date, to: Date, halfDay?: string | null): number {
  if (halfDay) {
    const day = from.getUTCDay();
    return day === 0 || day === 6 ? 0 : 0.5;
  }
  return weekdaysBetween(from, to).length;
}
