import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { prisma, logger } = vi.hoisted(() => {
  const prisma = {
    company: { findFirst: vi.fn() },
    attendanceSession: { findMany: vi.fn(), updateMany: vi.fn() },
    attendance: { update: vi.fn() },
    shift: { findFirst: vi.fn() },
    $transaction: vi.fn(),
  };
  return { prisma, logger: { info: vi.fn(), error: vi.fn() } };
});

vi.mock("../../src/config/prisma", () => ({ default: prisma }));
vi.mock("../../src/config/logger", () => ({ default: logger }));

import { autoClockOutStaleSessions, startAutoClockOut } from "../../src/utils/autoClockOut";

const NOW = "2026-10-28T10:00:00Z"; // 15:30 IST on the 28th
const shift = { fullDayMinutes: 480, halfDayMinutes: 240 };

const openSession = (over: Record<string, unknown> = {}) => ({
  id: "s1",
  attendanceId: "a1",
  clockIn: new Date("2026-10-27T05:00:00Z"), // 10:30 IST on the 27th
  clockOut: null,
  attendance: { id: "a1", shift },
  ...over,
});

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(NOW));
  Object.values(prisma).forEach((m) =>
    typeof m === "function" ? m.mockReset() : Object.values(m).forEach((f) => f.mockReset()),
  );
  logger.info.mockReset();
  logger.error.mockReset();
  prisma.company.findFirst.mockResolvedValue({ timezone: "Asia/Kolkata" });
  prisma.attendanceSession.findMany.mockResolvedValue([]);
  prisma.attendanceSession.updateMany.mockResolvedValue({ count: 1 });
  prisma.attendance.update.mockResolvedValue({});
  prisma.shift.findFirst.mockResolvedValue(null);
  prisma.$transaction.mockImplementation(async (cb: (tx: unknown) => unknown) => cb(prisma));
});

afterEach(() => {
  vi.useRealTimers();
});

describe("autoClockOutStaleSessions", () => {
  it("does nothing when no sessions are open", async () => {
    expect(await autoClockOutStaleSessions()).toBe(0);
    expect(prisma.$transaction).not.toHaveBeenCalled();
    expect(logger.info).not.toHaveBeenCalled();
  });

  it("closes a session from a previous day at the end of that company day", async () => {
    prisma.attendanceSession.findMany
      .mockResolvedValueOnce([openSession()])
      .mockResolvedValueOnce([
        { clockIn: new Date("2026-10-27T05:00:00Z"), clockOut: new Date("2026-10-27T18:30:00Z") },
      ]);

    expect(await autoClockOutStaleSessions()).toBe(1);

    expect(prisma.attendanceSession.updateMany).toHaveBeenCalledWith({
      where: { id: "s1", clockOut: null },
      data: { clockOut: new Date("2026-10-27T18:30:00.000Z") },
    });
    expect(logger.info).toHaveBeenCalledWith("Auto clock-out closed 1 open session(s)");
  });

  it("recomputes work minutes and status from all sessions of the day", async () => {
    prisma.attendanceSession.findMany
      .mockResolvedValueOnce([openSession()])
      .mockResolvedValueOnce([
        { clockIn: new Date("2026-10-27T03:30:00Z"), clockOut: new Date("2026-10-27T07:30:00Z") }, // 240
        { clockIn: new Date("2026-10-27T08:30:00Z"), clockOut: new Date("2026-10-27T18:30:00Z") }, // 600
      ]);

    await autoClockOutStaleSessions();

    expect(prisma.attendance.update).toHaveBeenCalledWith({
      where: { id: "a1" },
      data: { workMinutes: 840, status: "PRESENT" },
    });
  });

  it("marks a short day as half day or absent according to the shift", async () => {
    const closed = (minutes: number) => [
      { clockIn: new Date("2026-10-27T05:00:00Z"), clockOut: new Date(Date.parse("2026-10-27T05:00:00Z") + minutes * 60_000) },
    ];
    prisma.attendanceSession.findMany
      .mockResolvedValueOnce([openSession()])
      .mockResolvedValueOnce(closed(300))
      .mockResolvedValueOnce([openSession({ id: "s2" })])
      .mockResolvedValueOnce(closed(30));

    await autoClockOutStaleSessions();
    await autoClockOutStaleSessions();

    expect(prisma.attendance.update.mock.calls[0][0].data).toEqual({ workMinutes: 300, status: "HALF_DAY" });
    expect(prisma.attendance.update.mock.calls[1][0].data).toEqual({ workMinutes: 30, status: "ABSENT" });
  });

  it("falls back to the default shift when the attendance has none", async () => {
    prisma.shift.findFirst.mockResolvedValue(shift);
    prisma.attendanceSession.findMany
      .mockResolvedValueOnce([openSession({ attendance: { id: "a1", shift: null } })])
      .mockResolvedValueOnce([
        { clockIn: new Date("2026-10-27T05:00:00Z"), clockOut: new Date("2026-10-27T18:30:00Z") },
      ]);

    await autoClockOutStaleSessions();

    expect(prisma.shift.findFirst).toHaveBeenCalledWith({ where: { isDefault: true } });
    expect(prisma.attendance.update.mock.calls[0][0].data.status).toBe("PRESENT");
  });

  it("keeps the existing status when no shift is available at all", async () => {
    prisma.attendanceSession.findMany
      .mockResolvedValueOnce([openSession({ attendance: { id: "a1", shift: null } })])
      .mockResolvedValueOnce([
        { clockIn: new Date("2026-10-27T05:00:00Z"), clockOut: new Date("2026-10-27T18:30:00Z") },
      ]);

    await autoClockOutStaleSessions();

    expect(prisma.attendance.update.mock.calls[0][0].data).toEqual({ workMinutes: 810 });
  });

  it("leaves sessions that started on the current company day alone", async () => {
    prisma.attendanceSession.findMany.mockResolvedValueOnce([
      openSession({ clockIn: new Date("2026-10-28T04:00:00Z") }),
    ]);

    expect(await autoClockOutStaleSessions()).toBe(0);
    expect(prisma.attendanceSession.updateMany).not.toHaveBeenCalled();
  });

  it("uses the company timezone to decide which day a session belongs to", async () => {
    // 20:00Z on the 27th is already the 28th in IST, so it is not stale at 15:30 IST on the 28th.
    prisma.attendanceSession.findMany.mockResolvedValueOnce([
      openSession({ clockIn: new Date("2026-10-27T20:00:00Z") }),
    ]);
    expect(await autoClockOutStaleSessions()).toBe(0);

    // In UTC the same session started on the 27th and is stale.
    prisma.company.findFirst.mockResolvedValue({ timezone: "UTC" });
    prisma.attendanceSession.findMany
      .mockResolvedValueOnce([openSession({ clockIn: new Date("2026-10-27T20:00:00Z") })])
      .mockResolvedValueOnce([]);
    expect(await autoClockOutStaleSessions()).toBe(1);
    expect(prisma.attendanceSession.updateMany.mock.calls[0][0].data.clockOut).toEqual(
      new Date("2026-10-28T00:00:00.000Z"),
    );
  });

  it("defaults to Asia/Kolkata when no company exists", async () => {
    prisma.company.findFirst.mockResolvedValue(null);
    prisma.attendanceSession.findMany.mockResolvedValueOnce([openSession()]).mockResolvedValueOnce([]);

    await autoClockOutStaleSessions();

    expect(prisma.attendanceSession.updateMany.mock.calls[0][0].data.clockOut).toEqual(
      new Date("2026-10-27T18:30:00.000Z"),
    );
  });

  it("skips a session another worker already closed", async () => {
    prisma.attendanceSession.updateMany.mockResolvedValue({ count: 0 });
    prisma.attendanceSession.findMany.mockResolvedValueOnce([openSession()]);

    expect(await autoClockOutStaleSessions()).toBe(0);
    expect(prisma.attendance.update).not.toHaveBeenCalled();
  });

  it("closes every stale session and counts them", async () => {
    prisma.attendanceSession.findMany
      .mockResolvedValueOnce([openSession(), openSession({ id: "s2", attendanceId: "a2" })])
      .mockResolvedValue([]);

    expect(await autoClockOutStaleSessions()).toBe(2);
    expect(logger.info).toHaveBeenCalledWith("Auto clock-out closed 2 open session(s)");
  });
});

describe("startAutoClockOut", () => {
  it("runs immediately and again just after the next company midnight", async () => {
    startAutoClockOut();
    await vi.advanceTimersByTimeAsync(0);
    expect(prisma.attendanceSession.findMany).toHaveBeenCalledTimes(1);

    // next midnight IST is 18:30Z = 8.5h away, plus a 2s safety margin
    await vi.advanceTimersByTimeAsync(8.5 * 3_600_000 + 1_000);
    expect(prisma.attendanceSession.findMany).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(1_500);
    expect(prisma.attendanceSession.findMany).toHaveBeenCalledTimes(2);
  });

  it("logs the failure and retries after a minute", async () => {
    const err = new Error("db down");
    prisma.attendanceSession.findMany.mockRejectedValueOnce(err);

    startAutoClockOut();
    await vi.advanceTimersByTimeAsync(0);
    expect(logger.error).toHaveBeenCalledWith({ err }, "Auto clock-out failed");

    await vi.advanceTimersByTimeAsync(59_000);
    expect(prisma.attendanceSession.findMany).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1_500);
    expect(prisma.attendanceSession.findMany).toHaveBeenCalledTimes(2);
  });
});
