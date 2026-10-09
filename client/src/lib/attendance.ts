export function formatHMS(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return [h, m, s % 60].map((n) => String(n).padStart(2, "0")).join(":");
}

/** 465 -> "7h 45m" (for stored minutes) */
export function formatMinutes(minutes: number): string {
  const m = Math.max(0, Math.round(minutes));
  const h = Math.floor(m / 60);
  return h ? `${h}h ${m % 60}m` : `${m}m`;
}

/** Today's date as YYYY-MM-DD in the company timezone (for date pickers and min/max). */
export function companyToday(timeZone = "Asia/Kolkata"): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone, year: "numeric", month: "2-digit", day: "2-digit",
  }).format(new Date());
}

/** "2026-10-05" + "09:30" -> "2026-10-05T09:30:00+05:30".
 *  The server decides which day a time belongs to using the company timezone,
 *  so requested times are built in that zone, not in the browser's. */
export function companyDateTime(date: string, time: string, offset = "+05:30"): string {
  return `${date}T${time}:00${offset}`;
}

/** Display a stored instant in the company timezone, e.g. "09:30 AM". */
export function formatTime(iso: string, timeZone = "Asia/Kolkata"): string {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone, hour: "2-digit", minute: "2-digit", hour12: true,
  }).format(new Date(iso));
}