/** The next date on or after `today` with this month (0-11) and day, as a UTC-midnight Date.
 *  A Feb 29 date falls on Mar 1 in non-leap years. */
export function nextOccurrence(month0: number, day: number, today: Date): Date {
  const y = today.getUTCFullYear();
  const next = new Date(Date.UTC(y, month0, day));
  return next.getTime() < today.getTime() ? new Date(Date.UTC(y + 1, month0, day)) : next;
}