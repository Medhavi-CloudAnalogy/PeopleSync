import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { attendanceResolvers } from "../../../../src/graphql/resolvers/attendance/attendance.resolver";
import { codeOf, createPrismaMock, ctxFor, failure, run } from "../../../helpers/attorg-mocks";

const { prisma, reset } = createPrismaMock();
const NOW = "2026-10-28T10:00:00Z"; // Wednesday, 15:30 IST
const TODAY = new Date("2026-10-28T00:00:00.000Z");

const shiftOf = (over: Record<string, unknown> = {}) => ({
  id: "sh1",
  name: "General",
  startTime: "09:30",
  endTime: "18:30",
  graceMinutes: 15,
  fullDayMinutes: 480,
  halfDayMinutes: 240,
  isDefault: true,
  isActive: true,
  ...over,
});
const sessionOf = (clockIn: string, clockOut: string | null, over: Record<string, unknown> = {}) => ({
  id: `s-${clockIn}`,
  clockIn: new Date(clockIn),
  clockOut: clockOut ? new Date(clockOut) : null,
  source: "WEB",
  ...over,
});
const attendanceOf = (over: Record<string, unknown> = {}) => ({
  id: "a1",
  employeeId: "e1",
  date: TODAY,
  status: "PRESENT",
  workMinutes: 0,
  sessions: [] as ReturnType<typeof sessionOf>[],
  shift: shiftOf(),
  employee: { id: "e1", employeeCode: "E001", firstName: "Ann", lastName: "Lee" },
  ...over,
});

const Q = attendanceResolvers.Query;
const M = attendanceResolvers.Mutation;

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(NOW));
  reset();
  prisma.company.findFirst.mockResolvedValue(null); // defaults to Asia/Kolkata
});

afterEach(() => {
  vi.useRealTimers();
});

describe("myAttendanceToday", () => {
  it("requires authentication", async () => {
    expect(await codeOf(run(Q.myAttendanceToday, {}, ctxFor(prisma, null)))).toBe("UNAUTHENTICATED");
  });

  it("returns null for accounts without an employee profile", async () => {
    const result = await run(Q.myAttendanceToday, {}, ctxFor(prisma, "EMPLOYEE", { viewerEmployeeId: null }));
    expect(result).toBeNull();
    expect(prisma.attendance.findUnique).not.toHaveBeenCalled();
  });

  it("looks up today's row by the company-local date", async () => {
    prisma.attendanceSession.findFirst.mockResolvedValue(null);
    prisma.attendance.findUnique.mockResolvedValue(null);

    const result = await run(Q.myAttendanceToday, {}, ctxFor(prisma, "EMPLOYEE"));

    expect(result).toBeNull();
    expect(prisma.attendance.findUnique.mock.calls[0][0].where).toEqual({
      employeeId_date: { employeeId: "e1", date: TODAY },
    });
  });

  it("uses the company timezone when picking today's date", async () => {
    vi.setSystemTime(new Date("2026-10-28T20:00:00Z")); // already the 29th in IST
    prisma.attendanceSession.findFirst.mockResolvedValue(null);
    prisma.attendance.findUnique.mockResolvedValue(null);

    await run(Q.myAttendanceToday, {}, ctxFor(prisma, "EMPLOYEE"));

    expect(prisma.attendance.findUnique.mock.calls[0][0].where.employeeId_date.date).toEqual(
      new Date("2026-10-29T00:00:00.000Z"),
    );
  });

  it("returns the day of a session left open earlier so it stays closable", async () => {
    prisma.attendanceSession.findFirst.mockResolvedValue({ attendanceId: "old" });
    prisma.attendance.findUnique.mockResolvedValue(
      attendanceOf({ id: "old", sessions: [sessionOf("2026-10-27T04:00:00Z", null)] }),
    );

    const result = await run(Q.myAttendanceToday, {}, ctxFor(prisma, "EMPLOYEE"));

    expect(prisma.attendance.findUnique.mock.calls[0][0].where).toEqual({ id: "old" });
    expect(result.openSince).toBe("2026-10-27T04:00:00.000Z");
  });

  it("maps the row to string dates, metrics and arrival", async () => {
    prisma.attendanceSession.findFirst.mockResolvedValue(null);
    prisma.attendance.findUnique.mockResolvedValue(
      attendanceOf({
        workMinutes: 240,
        sessions: [sessionOf("2026-10-28T04:30:00Z", "2026-10-28T08:30:00Z")],
      }),
    );

    const result = await run(Q.myAttendanceToday, {}, ctxFor(prisma, "EMPLOYEE"));

    expect(result).toMatchObject({
      id: "a1",
      date: "2026-10-28",
      status: "PRESENT",
      workMinutes: 240,
      grossMinutes: 240,
      effectiveMinutes: 240,
      breakMinutes: 0,
      openSince: null,
      arrival: { onTime: false, lateSeconds: 30 * 60 },
    });
    expect(result.sessions).toEqual([
      { id: "s-2026-10-28T04:30:00Z", clockIn: "2026-10-28T04:30:00.000Z", clockOut: "2026-10-28T08:30:00.000Z", source: "WEB" },
    ]);
  });
});

describe("remoteToday", () => {
  it("requires authentication", async () => {
    expect(await codeOf(run(Q.remoteToday, {}, ctxFor(prisma, null)))).toBe("UNAUTHENTICATED");
  });

  it("lists employees who clocked in remotely today", async () => {
    const ann = { id: "e1", employeeCode: "E001", firstName: "Ann", lastName: "Lee" };
    prisma.attendance.findMany.mockResolvedValue([{ employee: ann }]);

    const result = await run(Q.remoteToday, {}, ctxFor(prisma, "EMPLOYEE"));

    expect(result).toEqual([ann]);
    expect(prisma.attendance.findMany.mock.calls[0][0].where).toEqual({
      date: TODAY,
      sessions: { some: { source: "REMOTE_LOGIN" } },
    });
  });
});

describe("attendance list", () => {
  beforeEach(() => {
    prisma.attendance.findMany.mockResolvedValue([]);
    prisma.attendance.count.mockResolvedValue(0);
  });
  const list = (role: string | null, args: unknown = {}, opts = {}) =>
    run(Q.attendance, args, ctxFor(prisma, role, opts));
  const whereUsed = () => prisma.attendance.findMany.mock.calls[0][0].where;

  it("requires authentication", async () => {
    expect(await codeOf(list(null))).toBe("UNAUTHENTICATED");
  });

  it("restricts a plain employee to their own records", async () => {
    await list("EMPLOYEE");
    expect(whereUsed()).toEqual({ employeeId: "e1" });
  });

  it("shows a manager their own and their reports' records", async () => {
    await list("MANAGER");
    expect(whereUsed()).toEqual({ OR: [{ employeeId: "e1" }, { employee: { managerId: "e1" } }] });
  });

  it.each(["HR", "ADMIN", "SUPER_ADMIN"])("lets %s see everyone", async (role) => {
    await list(role);
    expect(whereUsed()).toEqual({});
  });

  it("rejects a non-privileged user without an employee profile", async () => {
    expect(await codeOf(list("EMPLOYEE", {}, { viewerEmployeeId: null }))).toBe("FORBIDDEN");
  });

  it("forbids an employee from filtering by someone else", async () => {
    prisma.employee.findUnique.mockResolvedValue({ managerId: "someone-else" });
    expect(await codeOf(list("EMPLOYEE", { employeeId: "e9" }))).toBe("FORBIDDEN");
    expect(prisma.attendance.findMany).not.toHaveBeenCalled();
  });

  it("forbids filtering by an unknown employee", async () => {
    prisma.employee.findUnique.mockResolvedValue(null);
    expect(await codeOf(list("MANAGER", { employeeId: "ghost" }))).toBe("FORBIDDEN");
  });

  it("allows a manager to filter by one of their reports", async () => {
    prisma.employee.findUnique.mockResolvedValue({ managerId: "e1" });
    await list("MANAGER", { employeeId: "e9" });
    expect(whereUsed()).toEqual({ employeeId: "e9" });
  });

  it("allows filtering by self without a lookup", async () => {
    await list("EMPLOYEE", { employeeId: "e1" });
    expect(prisma.employee.findUnique).not.toHaveBeenCalled();
    expect(whereUsed()).toEqual({ employeeId: "e1" });
  });

  it("allows HR to filter by any employee", async () => {
    await list("HR", { employeeId: "e9" });
    expect(whereUsed()).toEqual({ employeeId: "e9" });
  });

  it("applies date range and status filters", async () => {
    await list("HR", { from: "2026-10-01", to: "2026-10-31", status: "ABSENT" });
    expect(whereUsed()).toEqual({
      date: { gte: new Date("2026-10-01T00:00:00.000Z"), lte: new Date("2026-10-31T00:00:00.000Z") },
      status: "ABSENT",
    });
  });

  it("supports an open-ended date range", async () => {
    await list("HR", { from: "2026-10-01" });
    expect(whereUsed().date).toEqual({ gte: new Date("2026-10-01T00:00:00.000Z") });
  });

  it("defaults to page 1 of 20 and returns the total", async () => {
    prisma.attendance.count.mockResolvedValue(45);
    prisma.attendance.findMany.mockResolvedValue([attendanceOf()]);

    const result = await list("HR");

    expect(prisma.attendance.findMany.mock.calls[0][0]).toMatchObject({ skip: 0, take: 20 });
    expect(result).toMatchObject({ total: 45, page: 1, pageSize: 20 });
    expect(result.items).toHaveLength(1);
  });

  it("translates page and pageSize into skip and take", async () => {
    await list("HR", { page: 3, pageSize: 10 });
    expect(prisma.attendance.findMany.mock.calls[0][0]).toMatchObject({ skip: 20, take: 10 });
  });

  it.each([
    { page: 0 },
    { pageSize: 101 },
    { from: "28-10-2026" },
    { status: "SICK" },
    { employeeId: "" },
  ])("rejects invalid args %j", async (args) => {
    expect(await codeOf(list("HR", args))).toBe("BAD_USER_INPUT");
  });
});

describe("myAttendanceLog", () => {
  const log = (args: unknown, opts = {}) => run(Q.myAttendanceLog, args, ctxFor(prisma, "EMPLOYEE", opts));
  beforeEach(() => {
    prisma.attendance.findMany.mockResolvedValue([]);
    prisma.leaveRequest.findMany.mockResolvedValue([]);
    prisma.regularizationRequest.findMany.mockResolvedValue([]);
  });

  it("requires authentication", async () => {
    expect(await codeOf(run(Q.myAttendanceLog, { from: "2026-10-01", to: "2026-10-02" }, ctxFor(prisma, null)))).toBe(
      "UNAUTHENTICATED",
    );
  });

  it("requires an employee profile", async () => {
    const args = { from: "2026-10-01", to: "2026-10-02" };
    expect(await codeOf(log(args, { viewerEmployeeId: null }))).toBe("FORBIDDEN");
  });

  it.each([
    { from: "2026-10-01", to: "2026-02-30" },
    { from: "2026-13-01", to: "2026-13-02" },
    { from: "2026-10-05", to: "2026-10-01" },
    { from: "2026-01-01", to: "2026-06-01" },
    { from: "bad", to: "2026-10-01" },
  ])("rejects invalid range %j", async (args) => {
    expect(await codeOf(log(args))).toBe("BAD_USER_INPUT");
  });

  it("accepts a 92-day range and rejects 93 days", async () => {
    expect(await log({ from: "2026-07-01", to: "2026-10-01" })).toHaveLength(93);
    expect(await codeOf(log({ from: "2026-07-01", to: "2026-10-02" }))).toBe("BAD_USER_INPUT");
  });

  it("returns days newest first, classifying each one", async () => {
    // Fri 23, Sat 24, Sun 25, Mon 26, Tue 27
    prisma.attendance.findMany.mockResolvedValue([
      attendanceOf({
        id: "worked",
        date: new Date("2026-10-23T00:00:00Z"),
        sessions: [sessionOf("2026-10-23T04:00:00Z", "2026-10-23T12:00:00Z")],
      }),
      attendanceOf({ id: "empty", date: new Date("2026-10-26T00:00:00Z"), status: "ABSENT" }),
    ]);
    prisma.leaveRequest.findMany.mockResolvedValue([
      {
        fromDate: new Date("2026-10-27T00:00:00Z"),
        toDate: new Date("2026-10-27T00:00:00Z"),
        halfDay: true,
        leaveType: { name: "Casual" },
      },
    ]);
    prisma.regularizationRequest.findMany.mockResolvedValue([
      { date: new Date("2026-10-26T00:00:00Z"), status: "PENDING" },
    ]);

    const days = await log({ from: "2026-10-23", to: "2026-10-27" });

    expect(days.map((d: { date: string }) => d.date)).toEqual([
      "2026-10-27",
      "2026-10-26",
      "2026-10-25",
      "2026-10-24",
      "2026-10-23",
    ]);
    expect(days.map((d: { kind: string }) => d.kind)).toEqual([
      "LEAVE",
      "WORKDAY",
      "WEEKLY_OFF",
      "WEEKLY_OFF",
      "WORKDAY",
    ]);
    expect(days[0].leave).toEqual({ leaveType: "Casual", halfDay: true });
    expect(days[1].regularizationStatus).toBe("PENDING");
    expect(days[1].attendance.id).toBe("empty");
    expect(days[4].attendance.id).toBe("worked");
  });

  it("marks weekdays without a record as NO_RECORD and ON_LEAVE rows as LEAVE", async () => {
    prisma.attendance.findMany.mockResolvedValue([
      attendanceOf({ date: new Date("2026-10-27T00:00:00Z"), status: "ON_LEAVE" }),
    ]);

    const days = await log({ from: "2026-10-26", to: "2026-10-27" });

    expect(days.map((d: { kind: string }) => d.kind)).toEqual(["LEAVE", "NO_RECORD"]);
    expect(days[1].attendance).toBeNull();
  });

  it("queries only the viewer's own data inside the range", async () => {
    await log({ from: "2026-10-26", to: "2026-10-27" });
    const range = { gte: new Date("2026-10-26T00:00:00Z"), lte: new Date("2026-10-27T00:00:00Z") };
    expect(prisma.attendance.findMany.mock.calls[0][0].where).toEqual({ employeeId: "e1", date: range });
    expect(prisma.regularizationRequest.findMany.mock.calls[0][0].where).toEqual({ employeeId: "e1", date: range });
    expect(prisma.leaveRequest.findMany.mock.calls[0][0].where).toMatchObject({ employeeId: "e1", status: "APPROVED" });
  });
});

describe("attendanceStats", () => {
  const stats = (args: unknown, opts = {}) => run(Q.attendanceStats, args, ctxFor(prisma, "EMPLOYEE", opts));
  beforeEach(() => {
    prisma.employee.findUniqueOrThrow.mockResolvedValue({ managerId: "boss" });
    prisma.employee.findMany.mockResolvedValue([{ id: "e1" }, { id: "e2" }]);
    prisma.attendance.findMany.mockResolvedValue([]);
  });

  it("requires authentication", async () => {
    expect(await codeOf(run(Q.attendanceStats, { period: "THIS_MONTH" }, ctxFor(prisma, null)))).toBe("UNAUTHENTICATED");
  });

  it("requires an employee profile", async () => {
    expect(await codeOf(stats({ period: "THIS_MONTH" }, { viewerEmployeeId: null }))).toBe("FORBIDDEN");
  });

  it("rejects an unknown period", async () => {
    expect(await codeOf(stats({ period: "FOREVER" }))).toBe("BAD_USER_INPUT");
  });

  it("returns zeros when nobody worked", async () => {
    expect(await stats({ period: "THIS_MONTH" })).toEqual({
      me: { avgMinutesPerDay: 0, onTimePercent: 0 },
      team: { avgMinutesPerDay: 0, onTimePercent: 0 },
    });
  });

  it("compares the viewer against their team and ignores weekends and empty days", async () => {
    prisma.attendance.findMany.mockResolvedValue([
      attendanceOf({
        employeeId: "e1",
        date: new Date("2026-10-27T00:00:00Z"),
        sessions: [sessionOf("2026-10-27T04:00:00Z", "2026-10-27T12:00:00Z")], // 480, on time
      }),
      attendanceOf({
        employeeId: "e1",
        date: new Date("2026-10-26T00:00:00Z"),
        sessions: [sessionOf("2026-10-26T05:00:00Z", "2026-10-26T09:00:00Z")], // 240, late
      }),
      attendanceOf({
        employeeId: "e1",
        date: new Date("2026-10-25T00:00:00Z"), // Sunday
        sessions: [sessionOf("2026-10-25T05:00:00Z", "2026-10-25T09:00:00Z")],
      }),
      attendanceOf({ employeeId: "e1", date: new Date("2026-10-23T00:00:00Z"), sessions: [] }),
      attendanceOf({
        employeeId: "e2",
        date: new Date("2026-10-27T00:00:00Z"),
        shift: null,
        sessions: [sessionOf("2026-10-27T04:00:00Z", "2026-10-27T06:00:00Z")], // 120, no shift
      }),
    ]);

    expect(await stats({ period: "THIS_MONTH" })).toEqual({
      me: { avgMinutesPerDay: 360, onTimePercent: 50 },
      team: { avgMinutesPerDay: 280, onTimePercent: 33 },
    });
  });

  it("scopes the team to the manager's reports plus the viewer, excluding exited staff", async () => {
    await stats({ period: "THIS_MONTH" });
    expect(prisma.employee.findMany.mock.calls[0][0].where).toEqual({
      status: { not: "EXITED" },
      managerId: "boss",
    });
    expect(prisma.attendance.findMany.mock.calls[0][0].where.employeeId).toEqual({ in: ["e1", "e2"] });
  });

  it("uses the viewer as team lead when they have no manager", async () => {
    prisma.employee.findUniqueOrThrow.mockResolvedValue({ managerId: null });
    await stats({ period: "THIS_MONTH" });
    expect(prisma.employee.findMany.mock.calls[0][0].where.managerId).toBe("e1");
  });

  it("queries the preset period range", async () => {
    await stats({ period: "LAST_MONTH" });
    expect(prisma.attendance.findMany.mock.calls[0][0].where.date).toEqual({
      gte: new Date("2026-09-01T00:00:00Z"),
      lte: new Date("2026-09-30T00:00:00Z"),
    });
  });

  it("requires both dates for a custom range", async () => {
    expect(await codeOf(stats({ period: "CUSTOM_RANGE", from: "2026-10-01" }))).toBe("BAD_USER_INPUT");
  });

  it.each([
    { from: "2026-10-10", to: "2026-10-01" },
    { from: "2026-10-01", to: "2026-10-29" },
    { from: "2026-06-01", to: "2026-10-01" },
    { from: "2026-02-30", to: "2026-03-01" },
  ])("rejects invalid custom range %j", async (range) => {
    expect(await codeOf(stats({ period: "CUSTOM_RANGE", ...range }))).toBe("BAD_USER_INPUT");
  });

  it("accepts a custom range ending today", async () => {
    await stats({ period: "CUSTOM_RANGE", from: "2026-10-01", to: "2026-10-28" });
    expect(prisma.attendance.findMany.mock.calls[0][0].where.date).toEqual({
      gte: new Date("2026-10-01T00:00:00Z"),
      lte: TODAY,
    });
  });
});

describe("clockIn", () => {
  const clockIn = (args: unknown = {}, role: string | null = "EMPLOYEE", opts = {}) =>
    run(M.clockIn, args, ctxFor(prisma, role, opts));

  beforeEach(() => {
    prisma.employee.findUniqueOrThrow.mockResolvedValue({ status: "ACTIVE", shiftId: null });
    prisma.attendanceSession.findFirst.mockResolvedValue(null);
    prisma.shift.findFirst.mockResolvedValue(shiftOf());
    prisma.attendance.upsert.mockResolvedValue({ id: "a1" });
    prisma.attendanceSession.create.mockResolvedValue({});
    prisma.attendance.findUniqueOrThrow.mockResolvedValue(
      attendanceOf({ sessions: [sessionOf(NOW, null)] }),
    );
  });

  it("requires authentication", async () => {
    expect(await codeOf(clockIn({}, null))).toBe("UNAUTHENTICATED");
  });

  it("rejects a non-boolean remote flag", async () => {
    expect(await codeOf(clockIn({ remote: "yes" }))).toBe("BAD_USER_INPUT");
  });

  it("requires an employee profile", async () => {
    expect(await codeOf(clockIn({}, "EMPLOYEE", { viewerEmployeeId: null }))).toBe("FORBIDDEN");
  });

  it("blocks exited employees", async () => {
    prisma.employee.findUniqueOrThrow.mockResolvedValue({ status: "EXITED", shiftId: null });
    expect(await codeOf(clockIn())).toBe("FORBIDDEN");
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it("refuses a second clock-in while a session is open", async () => {
    prisma.attendanceSession.findFirst.mockResolvedValue({ id: "open" });
    const err = await failure(clockIn());
    expect(err.extensions.code).toBe("BAD_USER_INPUT");
    expect(err.message).toMatch(/already clocked in/i);
    expect(prisma.attendanceSession.create).not.toHaveBeenCalled();
  });

  it("fails when no shift is configured", async () => {
    prisma.shift.findFirst.mockResolvedValue(null);
    const err = await failure(clockIn());
    expect(err.extensions.code).toBe("BAD_USER_INPUT");
    expect(err.message).toMatch(/default shift/i);
  });

  it("opens a WEB session on today's attendance with the default shift", async () => {
    const result = await clockIn();

    expect(prisma.attendance.upsert).toHaveBeenCalledWith({
      where: { employeeId_date: { employeeId: "e1", date: TODAY } },
      create: { employeeId: "e1", date: TODAY, shiftId: "sh1", status: "PRESENT" },
      update: { status: "PRESENT" },
    });
    expect(prisma.attendanceSession.create).toHaveBeenCalledWith({
      data: {
        attendanceId: "a1",
        employeeId: "e1",
        clockIn: new Date(NOW),
        source: "WEB",
        ip: "10.0.0.1",
        userAgent: "vitest",
      },
    });
    expect(result.openSince).toBe(new Date(NOW).toISOString());
  });

  it("records REMOTE_LOGIN when clocking in remotely", async () => {
    await clockIn({ remote: true });
    expect(prisma.attendanceSession.create.mock.calls[0][0].data.source).toBe("REMOTE_LOGIN");
  });

  it("prefers the employee's assigned shift over the default", async () => {
    prisma.employee.findUniqueOrThrow.mockResolvedValue({ status: "ACTIVE", shiftId: "night" });
    prisma.shift.findUnique.mockResolvedValue(shiftOf({ id: "night" }));

    await clockIn();

    expect(prisma.shift.findFirst).not.toHaveBeenCalled();
    expect(prisma.attendance.upsert.mock.calls[0][0].create.shiftId).toBe("night");
  });

  it("falls back to the default shift when the assigned one no longer exists", async () => {
    prisma.employee.findUniqueOrThrow.mockResolvedValue({ status: "ACTIVE", shiftId: "gone" });
    prisma.shift.findUnique.mockResolvedValue(null);

    await clockIn();

    expect(prisma.attendance.upsert.mock.calls[0][0].create.shiftId).toBe("sh1");
  });

  it("writes an audit entry in the same transaction", async () => {
    await clockIn({ remote: true }, "EMPLOYEE", { userId: "user-7" });
    expect(prisma.auditLog.create).toHaveBeenCalledWith({
      data: {
        actorId: "user-7",
        action: "attendance.clock_in",
        entity: "Attendance",
        entityId: "a1",
        changes: { clockIn: new Date(NOW).toISOString(), remote: true },
      },
    });
  });

  it("maps the unique-index race to 'already clocked in'", async () => {
    prisma.attendanceSession.create.mockRejectedValue({ code: "P2002" });
    const err = await failure(clockIn());
    expect(err.extensions.code).toBe("BAD_USER_INPUT");
    expect(err.message).toMatch(/already clocked in/i);
  });

  it("rethrows unexpected database errors", async () => {
    const boom = new Error("connection lost");
    prisma.attendanceSession.create.mockRejectedValue(boom);
    await expect(clockIn()).rejects.toBe(boom);
  });
});

describe("clockOut", () => {
  const clockOut = (role: string | null = "EMPLOYEE", opts = {}) =>
    run(M.clockOut, {}, ctxFor(prisma, role, opts));
  const open = (over: Record<string, unknown> = {}) => ({
    id: "s1",
    attendanceId: "a1",
    clockIn: new Date("2026-10-28T04:00:00Z"),
    clockOut: null,
    attendance: { id: "a1", shift: shiftOf() },
    ...over,
  });

  beforeEach(() => {
    prisma.attendanceSession.findFirst.mockResolvedValue(open());
    prisma.attendanceSession.updateMany.mockResolvedValue({ count: 1 });
    prisma.attendanceSession.findMany.mockResolvedValue([
      { clockIn: new Date("2026-10-28T04:00:00Z"), clockOut: new Date(NOW) }, // 360 minutes
    ]);
    prisma.attendance.update.mockResolvedValue({});
    prisma.attendance.findUniqueOrThrow.mockResolvedValue(attendanceOf());
  });

  it("requires authentication", async () => {
    expect(await codeOf(clockOut(null))).toBe("UNAUTHENTICATED");
  });

  it("requires an employee profile", async () => {
    expect(await codeOf(clockOut("EMPLOYEE", { viewerEmployeeId: null }))).toBe("FORBIDDEN");
  });

  it("fails when there is no open session", async () => {
    prisma.attendanceSession.findFirst.mockResolvedValue(null);
    const err = await failure(clockOut());
    expect(err.extensions.code).toBe("BAD_USER_INPUT");
    expect(err.message).toMatch(/not clocked in/i);
    expect(prisma.attendance.update).not.toHaveBeenCalled();
  });

  it("fails when a concurrent clock-out already closed the session", async () => {
    prisma.attendanceSession.updateMany.mockResolvedValue({ count: 0 });
    expect(await codeOf(clockOut())).toBe("BAD_USER_INPUT");
    expect(prisma.attendance.update).not.toHaveBeenCalled();
  });

  it("closes only the viewer's open session with a guarded update", async () => {
    await clockOut();
    expect(prisma.attendanceSession.findFirst.mock.calls[0][0].where).toEqual({ employeeId: "e1", clockOut: null });
    expect(prisma.attendanceSession.updateMany).toHaveBeenCalledWith({
      where: { id: "s1", clockOut: null },
      data: { clockOut: new Date(NOW) },
    });
  });

  it("stores work minutes and a half-day status for a short day", async () => {
    await clockOut();
    expect(prisma.attendance.update).toHaveBeenCalledWith({
      where: { id: "a1" },
      data: { workMinutes: 360, status: "HALF_DAY" },
    });
  });

  it("marks the day PRESENT once the full-day threshold is reached", async () => {
    prisma.attendanceSession.findMany.mockResolvedValue([
      { clockIn: new Date("2026-10-28T00:00:00Z"), clockOut: new Date(NOW) }, // 600
    ]);
    await clockOut();
    expect(prisma.attendance.update.mock.calls[0][0].data).toEqual({ workMinutes: 600, status: "PRESENT" });
  });

  it("marks the day ABSENT when worked time is below the half-day threshold", async () => {
    prisma.attendanceSession.findMany.mockResolvedValue([
      { clockIn: new Date("2026-10-28T09:00:00Z"), clockOut: new Date(NOW) }, // 60
    ]);
    await clockOut();
    expect(prisma.attendance.update.mock.calls[0][0].data.status).toBe("ABSENT");
  });

  it("falls back to the default shift when the attendance has none", async () => {
    prisma.attendanceSession.findFirst.mockResolvedValue(open({ attendance: { id: "a1", shift: null } }));
    prisma.shift.findFirst.mockResolvedValue(shiftOf({ fullDayMinutes: 300 }));

    await clockOut();

    expect(prisma.attendance.update.mock.calls[0][0].data.status).toBe("PRESENT");
  });

  it("fails when no shift can be found at all", async () => {
    prisma.attendanceSession.findFirst.mockResolvedValue(open({ attendance: { id: "a1", shift: null } }));
    prisma.shift.findFirst.mockResolvedValue(null);
    expect(await codeOf(clockOut())).toBe("BAD_USER_INPUT");
  });

  it("audits the clock-out", async () => {
    await clockOut("EMPLOYEE", { userId: "user-7" });
    expect(prisma.auditLog.create).toHaveBeenCalledWith({
      data: {
        actorId: "user-7",
        action: "attendance.clock_out",
        entity: "Attendance",
        entityId: "a1",
        changes: { clockOut: new Date(NOW).toISOString(), workMinutes: 360, status: "HALF_DAY" },
      },
    });
  });

  it("returns the refreshed attendance DTO", async () => {
    const result = await clockOut();
    expect(result).toMatchObject({ id: "a1", date: "2026-10-28", openSince: null });
  });
});
