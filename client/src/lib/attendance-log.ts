export type Period = "LAST_WEEK" | "LAST_MONTH" | "LAST_30_DAYS" | "THIS_MONTH" | "CUSTOM_RANGE";

export function clockLabel(hhmm: string) {
  const [h, m] = hhmm.split(":").map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return hhmm;
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

export function shiftDate(date: string, days: number) {
  const value = new Date(`${date}T00:00:00.000Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}

export function periodRange(period: Period, today: string) {
  if (period === "LAST_MONTH") {
    const first = new Date(`${today.slice(0, 7)}-01T00:00:00.000Z`);
    first.setUTCDate(0);
    const from = `${first.getUTCFullYear()}-${String(first.getUTCMonth() + 1).padStart(2, "0")}-01`;
    return { from, to: first.toISOString().slice(0, 10) };
  }
  if (period === "THIS_MONTH") return { from: `${today.slice(0, 7)}-01`, to: today };
  if (period === "LAST_WEEK") {
    const daysSinceMonday = (new Date(`${today}T00:00:00.000Z`).getUTCDay() + 6) % 7;
    const thisMonday = shiftDate(today, -daysSinceMonday);
    return { from: shiftDate(thisMonday, -7), to: shiftDate(thisMonday, -1) };
  }
  return { from: shiftDate(today, -29), to: today };
}

export function dateLabel(value: string, options: Intl.DateTimeFormatOptions = {}) {
  return new Intl.DateTimeFormat(undefined, {
    weekday: "short",
    day: "2-digit",
    month: "short",
    ...options,
  }).format(new Date(`${value}T12:00:00`));
}

export function lateLabel(seconds: number) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = seconds % 60;
  if (hours > 0) return `${hours}:${String(minutes).padStart(2, "0")}:${String(remainingSeconds).padStart(2, "0")} late`;
  if (minutes > 0) return `${minutes}:${String(remainingSeconds).padStart(2, "0")} late`;
  return `${remainingSeconds}s late`;
}

export function timeOfDay(iso: string) {
  const date = new Date(iso);
  return date.getHours() * 60 + date.getMinutes();
}

export function shiftTimeOfDay(value: string) {
  const [hours, minutes] = value.split(":").map(Number);
  return hours * 60 + minutes;
}
