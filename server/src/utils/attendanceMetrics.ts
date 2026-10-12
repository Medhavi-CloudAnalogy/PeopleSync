const MINUTE_MS = 60_000;
const DAY_MS = 86_400_000;

type Session = { clockIn: Date; clockOut: Date | null };

export const isWeeklyOff = (date: Date) => [0, 6].includes(date.getUTCDay());

export function sessionMetrics(sessions: Session[], now = new Date()) {
  if (sessions.length === 0) {
    return { grossMinutes: 0, effectiveMinutes: 0, breakMinutes: 0 };
  }

  const end = (session: Session) => (session.clockOut ?? now).getTime();
  const first = Math.min(...sessions.map((session) => session.clockIn.getTime()));
  const last = Math.max(...sessions.map(end));
  const effectiveMinutes = Math.floor(
    sessions.reduce(
      (total, session) => total + Math.max(0, end(session) - session.clockIn.getTime()),
      0,
    ) / MINUTE_MS,
  );
  const grossMinutes = Math.max(0, Math.floor((last - first) / MINUTE_MS));

  return {
    grossMinutes,
    effectiveMinutes,
    breakMinutes: Math.max(0, grossMinutes - effectiveMinutes),
  };
}

function timezoneOffsetMs(timeZone: string, at: Date) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    })
      .formatToParts(at)
      .map((part) => [part.type, part.value]),
  );
  return (
    Date.UTC(
      Number(parts.year),
      Number(parts.month) - 1,
      Number(parts.day),
      Number(parts.hour),
      Number(parts.minute),
      Number(parts.second),
    ) -
    at.getTime()
  );
}

export function zonedToUtc(date: Date, hhmm: string, timeZone: string) {
  const [hour, minute] = hhmm.split(":").map(Number);
  const localAsUtc = date.getTime() + (hour * 60 + minute) * MINUTE_MS;
  const guess = new Date(localAsUtc);
  return new Date(localAsUtc - timezoneOffsetMs(timeZone, guess));
}

export function arrival(
  date: Date,
  sessions: Session[],
  shift: { startTime: string; graceMinutes: number } | null,
  timeZone: string,
) {
  if (!shift || sessions.length === 0) return null;

  const firstClockIn = Math.min(...sessions.map((session) => session.clockIn.getTime()));
  const lateMs = firstClockIn - zonedToUtc(date, shift.startTime, timeZone).getTime();
  if (lateMs <= shift.graceMinutes * MINUTE_MS) return { onTime: true, lateSeconds: 0 };
  return { onTime: false, lateSeconds: Math.floor(lateMs / 1000) };
}

export function statsRange(
  period: "LAST_WEEK" | "LAST_MONTH" | "LAST_30_DAYS" | "THIS_MONTH",
  today: Date,
) {
  if (period === "LAST_MONTH") {
    return {
      from: new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - 1, 1)),
      to: new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 0)),
    };
  }
  if (period === "LAST_30_DAYS") {
    return { from: new Date(today.getTime() - 29 * DAY_MS), to: today };
  }
  if (period === "THIS_MONTH") {
    return {
      from: new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 1)),
      to: today,
    };
  }

  const thisMonday = today.getTime() - ((today.getUTCDay() + 6) % 7) * DAY_MS;
  return {
    from: new Date(thisMonday - 7 * DAY_MS),
    to: new Date(thisMonday - DAY_MS),
  };
}
