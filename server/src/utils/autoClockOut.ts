import prisma from "../config/prisma";
import logger from "../config/logger";
import { companyDate, sumWorkMinutes, deriveStatus } from "./attendance";

const DEFAULT_TZ = "Asia/Kolkata";
const DAY_MS = 86_400_000;

function tzOffsetMs(at: Date, timeZone: string) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone,
      hourCycle: "h23",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
    })
      .formatToParts(at)
      .map((x) => [x.type, Number(x.value)]),
  );
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(at.getTime() / 1000) * 1000;
}

/** The instant of 00:00 (company time) that starts the day after `date`. */
function endOfCompanyDay(date: Date, timeZone: string) {
  const localMidnightAsUtc = date.getTime() + DAY_MS;
  return new Date(localMidnightAsUtc - tzOffsetMs(new Date(localMidnightAsUtc), timeZone));
}

async function companyTimezone() {
  const c = await prisma.company.findFirst({ select: { timezone: true } });
  return c?.timezone ?? DEFAULT_TZ;
}

/** Closes every session still open from a previous company day, at midnight of the day it started. */
export async function autoClockOutStaleSessions() {
  const timeZone = await companyTimezone();
  const today = companyDate(new Date(), timeZone);

  const open = await prisma.attendanceSession.findMany({
    where: { clockOut: null },
    include: { attendance: { include: { shift: true } } },
  });

  let closed = 0;
  for (const session of open) {
    const day = companyDate(session.clockIn, timeZone);
    if (day.getTime() >= today.getTime()) continue;

    const clockOut = endOfCompanyDay(day, timeZone);
    await prisma.$transaction(async (tx) => {
      const res = await tx.attendanceSession.updateMany({
        where: { id: session.id, clockOut: null },
        data: { clockOut },
      });
      if (res.count !== 1) return;

      const shift =
        session.attendance.shift ?? (await tx.shift.findFirst({ where: { isDefault: true } }));
      const sessions = await tx.attendanceSession.findMany({
        where: { attendanceId: session.attendanceId },
        select: { clockIn: true, clockOut: true },
      });
      const workMinutes = sumWorkMinutes(sessions);
      await tx.attendance.update({
        where: { id: session.attendanceId },
        data: {
          workMinutes,
          ...(shift ? { status: deriveStatus(workMinutes, shift, false) } : {}),
        },
      });
      closed += 1;
    });
  }
  if (closed > 0) logger.info(`Auto clock-out closed ${closed} open session(s)`);
  return closed;
}

/** Runs now (catch-up after downtime) and then every company midnight. */
export function startAutoClockOut() {
  const schedule = async () => {
    let delay = 60_000;
    try {
      await autoClockOutStaleSessions();
      const timeZone = await companyTimezone();
      const next = endOfCompanyDay(companyDate(new Date(), timeZone), timeZone);
      delay = Math.max(1_000, next.getTime() - Date.now()) + 2_000;
    } catch (err) {
      logger.error({ err }, "Auto clock-out failed");
    }
    setTimeout(() => void schedule(), Math.min(delay, 2 ** 31 - 1)).unref();
  };
  void schedule();
}
