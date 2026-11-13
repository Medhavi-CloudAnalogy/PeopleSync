import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { regularizationResolvers } from "../../../../src/graphql/resolvers/attendance/regularization.resolver";
import { notify, publishNotificationRefresh } from "../../../../src/utils/notifications";
import { codeOf, createPrismaMock, ctxFor, failure, run } from "../../../helpers/attorg-mocks";

vi.mock("../../../../src/utils/notifications", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../../../src/utils/notifications")>()),
  notify: vi.fn(async () => 0),
  managerOf: vi.fn(async () => null),
  hrRecipients: vi.fn(async () => []),
  submissionRecipients: vi.fn(async () => []),
  reviewerNotificationRecipients: vi.fn(async () => ["mgr"]),
  publishNotificationRefresh: vi.fn(async () => undefined),
}));

const { prisma, reset } = createPrismaMock();
const NOW = "2026-10-28T10:00:00Z"; // Wednesday 15:30 IST
const Q = regularizationResolvers.Query;
const M = regularizationResolvers.Mutation;

const person = { id: "e1", employeeCode: "E001", firstName: "Ann", lastName: "Lee" };
const requestRow = (over: Record<string, unknown> = {}) => ({
  id: "r1",
  employeeId: "e1",
  date: new Date("2026-10-27T00:00:00Z"),
  clockIn: new Date("2026-10-27T04:00:00Z"),
  clockOut: new Date("2026-10-27T12:00:00Z"),
  entries: null,
  reason: "Forgot to clock in",
  status: "PENDING",
  reviewNote: null,
  reviewedAt: null,
  createdAt: new Date("2026-10-27T13:00:00Z"),
  employee: person,
  reviewedBy: null,
  ...over,
});
const entry = (clockIn: string, clockOut: string) => ({ clockIn, clockOut });
const validInput = (over: Record<string, unknown> = {}) => ({
  input: {
    date: "2026-10-27",
    entries: [entry("2026-10-27T04:00:00Z", "2026-10-27T12:00:00Z")],
    reason: "Forgot to clock in",
    ...over,
  },
});
const shift = { id: "sh1", fullDayMinutes: 480, halfDayMinutes: 240 };

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers();
  vi.setSystemTime(new Date(NOW));
  reset();
  prisma.company.findFirst.mockResolvedValue(null);
});

afterEach(() => {
  vi.useRealTimers();
});

describe("myRegularizations", () => {
  const list = (args: unknown = {}, opts = {}) => run(Q.myRegularizations, args, ctxFor(prisma, "EMPLOYEE", opts));

  it("requires authentication", async () => {
    expect(await codeOf(run(Q.myRegularizations, {}, ctxFor(prisma, null)))).toBe("UNAUTHENTICATED");
  });

  it("returns an empty page for accounts without an employee profile", async () => {
    expect(await list({ page: 2, pageSize: 5 }, { viewerEmployeeId: null })).toEqual({
      items: [],
      total: 0,
      page: 2,
      pageSize: 5,
    });
    expect(prisma.regularizationRequest.findMany).not.toHaveBeenCalled();
  });

  it("lists only the viewer's requests, newest first, with paging", async () => {
    prisma.regularizationRequest.findMany.mockResolvedValue([requestRow()]);
    prisma.regularizationRequest.count.mockResolvedValue(11);

    const result = await list({ page: 2, pageSize: 10 });

    expect(prisma.regularizationRequest.findMany.mock.calls[0][0]).toMatchObject({
      where: { employeeId: "e1" },
      orderBy: { createdAt: "desc" },
      skip: 10,
      take: 10,
    });
    expect(result).toMatchObject({ total: 11, page: 2, pageSize: 10 });
    expect(result.items[0]).toMatchObject({ id: "r1", date: "2026-10-27", status: "PENDING", reviewedAt: null });
  });

  it("filters by status", async () => {
    prisma.regularizationRequest.findMany.mockResolvedValue([]);
    await list({ status: "APPROVED" });
    expect(prisma.regularizationRequest.findMany.mock.calls[0][0].where).toEqual({ employeeId: "e1", status: "APPROVED" });
  });

  it("rejects an unknown status", async () => {
    expect(await codeOf(list({ status: "DONE" }))).toBe("BAD_USER_INPUT");
  });

  it("falls back to the single clock-in/out pair when entries are missing", async () => {
    prisma.regularizationRequest.findMany.mockResolvedValue([requestRow()]);
    const { items } = await list();
    expect(items[0].entries).toEqual([
      { clockIn: "2026-10-27T04:00:00.000Z", clockOut: "2026-10-27T12:00:00.000Z" },
    ]);
  });

  it("returns stored entries when present", async () => {
    const entries = [entry("2026-10-27T04:00:00.000Z", "2026-10-27T08:00:00.000Z"), entry("2026-10-27T09:00:00.000Z", "2026-10-27T12:00:00.000Z")];
    prisma.regularizationRequest.findMany.mockResolvedValue([requestRow({ entries })]);
    const { items } = await list();
    expect(items[0].entries).toEqual(entries);
  });
});

describe("myRegularizationBalance", () => {
  const balance = (opts = {}) => run(Q.myRegularizationBalance, {}, ctxFor(prisma, "EMPLOYEE", opts));

  it("requires authentication", async () => {
    expect(await codeOf(run(Q.myRegularizationBalance, {}, ctxFor(prisma, null)))).toBe("UNAUTHENTICATED");
  });

  it("gives the full allowance to accounts without an employee profile", async () => {
    expect(await balance({ viewerEmployeeId: null })).toEqual({ limit: 4, used: 0, remaining: 4 });
  });

  it("counts pending and approved requests created this company month", async () => {
    prisma.regularizationRequest.count.mockResolvedValue(3);

    expect(await balance()).toEqual({ limit: 4, used: 3, remaining: 1 });
    expect(prisma.regularizationRequest.count).toHaveBeenCalledWith({
      where: {
        employeeId: "e1",
        status: { in: ["PENDING", "APPROVED"] },
        createdAt: { gte: new Date("2026-09-30T18:30:00.000Z") }, // Oct 1 00:00 IST
      },
    });
  });

  it("never reports a negative remainder", async () => {
    prisma.regularizationRequest.count.mockResolvedValue(9);
    expect(await balance()).toEqual({ limit: 4, used: 9, remaining: 0 });
  });
});

describe("regularizationQueue", () => {
  const queue = (role: string | null, args: unknown = {}, opts = {}) =>
    run(Q.regularizationQueue, args, ctxFor(prisma, role, opts));
  const whereUsed = () => prisma.regularizationRequest.findMany.mock.calls[0][0].where;
  beforeEach(() => {
    prisma.regularizationRequest.findMany.mockResolvedValue([]);
    prisma.regularizationRequest.count.mockResolvedValue(0);
  });

  it("requires authentication", async () => {
    expect(await codeOf(queue(null))).toBe("UNAUTHENTICATED");
  });

  it("is closed to plain employees", async () => {
    expect(await codeOf(queue("EMPLOYEE"))).toBe("FORBIDDEN");
  });

  it.each(["HR", "ADMIN", "SUPER_ADMIN"])("shows %s all pending requests except their own", async (role) => {
    await queue(role);
    expect(whereUsed()).toEqual({ status: "PENDING", employeeId: { not: "e1" } });
  });

  it("lets privileged users without an employee profile see everything", async () => {
    await queue("HR", {}, { viewerEmployeeId: null });
    expect(whereUsed()).toEqual({ status: "PENDING" });
  });

  it("limits a manager to their direct reports", async () => {
    await queue("MANAGER");
    expect(whereUsed()).toEqual({
      status: "PENDING",
      employeeId: { not: "e1" },
      employee: { managerId: "e1" },
    });
  });

  it("rejects a manager without an employee profile", async () => {
    expect(await codeOf(queue("MANAGER", {}, { viewerEmployeeId: null }))).toBe("FORBIDDEN");
  });

  it("honours the status filter", async () => {
    await queue("HR", { status: "REJECTED" });
    expect(whereUsed().status).toBe("REJECTED");
  });
});

describe("requestRegularization", () => {
  const request = (args: unknown = validInput(), role: string | null = "EMPLOYEE", opts = {}) =>
    run(M.requestRegularization, args, ctxFor(prisma, role, opts));

  beforeEach(() => {
    prisma.employee.findUniqueOrThrow.mockResolvedValue({ status: "ACTIVE" });
    prisma.regularizationRequest.findFirst.mockResolvedValue(null);
    prisma.regularizationRequest.count.mockResolvedValue(0);
    prisma.regularizationRequest.create.mockImplementation(async ({ data }) => requestRow({ ...data, id: "new" }));
  });

  it("requires authentication", async () => {
    expect(await codeOf(request(validInput(), null))).toBe("UNAUTHENTICATED");
  });

  it.each([
    ["a malformed date", { date: "27/10/2026" }],
    ["no entries", { entries: [] }],
    ["too many entries", { entries: Array.from({ length: 11 }, () => entry("2026-10-27T04:00:00Z", "2026-10-27T05:00:00Z")) }],
    ["a non-ISO timestamp", { entries: [entry("yesterday", "2026-10-27T05:00:00Z")] }],
    ["a too-short reason", { reason: "no" }],
    ["a whitespace-only reason", { reason: "      " }],
    ["an oversized reason", { reason: "x".repeat(501) }],
  ])("rejects %s with BAD_USER_INPUT", async (_name, over) => {
    expect(await codeOf(request(validInput(over)))).toBe("BAD_USER_INPUT");
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it("requires an employee profile", async () => {
    expect(await codeOf(request(validInput(), "EMPLOYEE", { viewerEmployeeId: null }))).toBe("FORBIDDEN");
  });

  it("rejects a future date", async () => {
    const err = await failure(request(validInput({ date: "2026-10-29" })));
    expect(err.extensions.code).toBe("BAD_USER_INPUT");
    expect(err.message).toMatch(/future/i);
  });

  it("allows exactly 30 days back but not 31", async () => {
    await request(validInput({ date: "2026-09-28", entries: [entry("2026-09-28T04:00:00Z", "2026-09-28T12:00:00Z")] }));
    const err = await failure(
      request(validInput({ date: "2026-09-27", entries: [entry("2026-09-27T04:00:00Z", "2026-09-27T12:00:00Z")] })),
    );
    expect(err.message).toMatch(/older than 30 days/i);
  });

  it("rejects a clock-out that is not after clock-in", async () => {
    const err = await failure(
      request(validInput({ entries: [entry("2026-10-27T10:00:00Z", "2026-10-27T10:00:00Z")] })),
    );
    expect(err.message).toMatch(/after clock-in/i);
  });

  it("rejects a clock-out in the future", async () => {
    const err = await failure(
      request(validInput({ date: "2026-10-28", entries: [entry("2026-10-28T04:00:00Z", "2026-10-28T11:00:00Z")] })),
    );
    expect(err.message).toMatch(/future/i);
  });

  it("rejects sessions longer than 16 hours", async () => {
    const err = await failure(
      request(validInput({ entries: [entry("2026-10-26T20:00:00Z", "2026-10-27T12:30:00Z")] })),
    );
    expect(err.message).toMatch(/16 hours/);
  });

  it("accepts a session of exactly 16 hours", async () => {
    await expect(
      request(validInput({ entries: [entry("2026-10-26T20:00:00Z", "2026-10-27T12:00:00Z")] })),
    ).resolves.toBeDefined();
  });

  it("requires clock-in to fall on the selected date in company time", async () => {
    // 19:00Z on the 27th is already the 28th in IST
    const err = await failure(
      request(validInput({ entries: [entry("2026-10-27T19:00:00Z", "2026-10-27T21:00:00Z")] })),
    );
    expect(err.message).toMatch(/selected date/i);
  });

  it("rejects overlapping logs", async () => {
    const err = await failure(
      request(validInput({ entries: [entry("2026-10-27T04:00:00Z", "2026-10-27T08:00:00Z"), entry("2026-10-27T07:00:00Z", "2026-10-27T09:00:00Z")] })),
    );
    expect(err.message).toMatch(/overlap/i);
  });

  it("blocks exited employees", async () => {
    prisma.employee.findUniqueOrThrow.mockResolvedValue({ status: "EXITED" });
    expect(await codeOf(request())).toBe("FORBIDDEN");
  });

  it("refuses a second pending request for the same date", async () => {
    prisma.regularizationRequest.findFirst.mockResolvedValue({ id: "dup" });
    const err = await failure(request());
    expect(err.extensions.code).toBe("BAD_USER_INPUT");
    expect(err.message).toMatch(/already have a pending/i);
    expect(prisma.regularizationRequest.create).not.toHaveBeenCalled();
  });

  it("refuses when the monthly allowance is used up", async () => {
    prisma.regularizationRequest.count.mockResolvedValue(4);
    const err = await failure(request());
    expect(err.message).toMatch(/all 4 regularization requests/);
    expect(prisma.regularizationRequest.create).not.toHaveBeenCalled();
  });

  it("allows the last request of the month", async () => {
    prisma.regularizationRequest.count.mockResolvedValue(3);
    await expect(request()).resolves.toBeDefined();
  });

  it("stores sorted entries with the first clock-in and last clock-out", async () => {
    const result = await request(
      validInput({
        entries: [entry("2026-10-27T09:00:00Z", "2026-10-27T12:00:00Z"), entry("2026-10-27T04:00:00Z", "2026-10-27T08:00:00Z")],
      }),
    );

    expect(prisma.regularizationRequest.create.mock.calls[0][0].data).toEqual({
      employeeId: "e1",
      date: new Date("2026-10-27T00:00:00.000Z"),
      clockIn: new Date("2026-10-27T04:00:00.000Z"),
      clockOut: new Date("2026-10-27T12:00:00.000Z"),
      entries: [
        entry("2026-10-27T04:00:00.000Z", "2026-10-27T08:00:00.000Z"),
        entry("2026-10-27T09:00:00.000Z", "2026-10-27T12:00:00.000Z"),
      ],
      reason: "Forgot to clock in",
    });
    expect(result.id).toBe("new");
    expect(vi.mocked(notify).mock.calls[0][1]).toEqual(expect.objectContaining({
      recipientIds: ["mgr"], type: "REGULARIZATION_REQUESTED", link: "/attendance/regularizations",
    }));
  });

  it("trims the reason", async () => {
    await request(validInput({ reason: "  Forgot to clock in  " }));
    expect(prisma.regularizationRequest.create.mock.calls[0][0].data.reason).toBe("Forgot to clock in");
  });

  it("writes an audit entry", async () => {
    await request(validInput(), "EMPLOYEE", { userId: "user-7" });
    expect(prisma.auditLog.create.mock.calls[0][0].data).toMatchObject({
      actorId: "user-7",
      action: "regularization.request",
      entity: "RegularizationRequest",
      entityId: "new",
    });
  });
});

describe("cancelRegularization", () => {
  const cancel = (args: unknown = { id: "r1" }, role: string | null = "EMPLOYEE", opts = {}) =>
    run(M.cancelRegularization, args, ctxFor(prisma, role, opts));

  beforeEach(() => {
    prisma.regularizationRequest.findUnique.mockResolvedValue(requestRow());
    prisma.regularizationRequest.updateMany.mockResolvedValue({ count: 1 });
    prisma.regularizationRequest.findUniqueOrThrow.mockResolvedValue(requestRow({ status: "CANCELLED" }));
  });

  it("requires authentication", async () => {
    expect(await codeOf(cancel({ id: "r1" }, null))).toBe("UNAUTHENTICATED");
  });

  it("rejects an empty id", async () => {
    expect(await codeOf(cancel({ id: "" }))).toBe("BAD_USER_INPUT");
  });

  it("reports a missing request", async () => {
    prisma.regularizationRequest.findUnique.mockResolvedValue(null);
    expect((await failure(cancel())).message).toMatch(/not found/i);
  });

  it("hides other employees' requests behind 'not found'", async () => {
    prisma.regularizationRequest.findUnique.mockResolvedValue(requestRow({ employeeId: "other" }));
    expect((await failure(cancel())).message).toMatch(/not found/i);
    expect(prisma.regularizationRequest.updateMany).not.toHaveBeenCalled();
  });

  it("does not let an account without an employee profile cancel anything", async () => {
    expect(await codeOf(cancel({ id: "r1" }, "HR", { viewerEmployeeId: null }))).toBe("BAD_USER_INPUT");
  });

  it("only cancels pending requests", async () => {
    prisma.regularizationRequest.updateMany.mockResolvedValue({ count: 0 });
    expect((await failure(cancel())).message).toMatch(/only pending/i);
    expect(prisma.auditLog.create).not.toHaveBeenCalled();
  });

  it("cancels with a status-guarded update and audits it", async () => {
    const result = await cancel({ id: "r1" }, "EMPLOYEE", { userId: "user-7" });

    expect(prisma.regularizationRequest.updateMany).toHaveBeenCalledWith({
      where: { id: "r1", status: "PENDING" },
      data: { status: "CANCELLED" },
    });
    expect(prisma.auditLog.create.mock.calls[0][0].data).toMatchObject({
      actorId: "user-7",
      action: "regularization.cancel",
      entityId: "r1",
    });
    expect(result.status).toBe("CANCELLED");
    expect(vi.mocked(notify).mock.calls[0][1]).toEqual(expect.objectContaining({
      type: "REGULARIZATION_CANCELLED", link: "/attendance/regularizations?status=CANCELLED",
    }));
  });
});

describe("reviewRegularization", () => {
  const review = (args: unknown, role: string | null = "HR", opts = {}) =>
    run(M.reviewRegularization, args, ctxFor(prisma, role, { viewerEmployeeId: "hr1", ...opts }));
  const pending = (over: Record<string, unknown> = {}) =>
    requestRow({ employee: { managerId: "mgr", shiftId: null }, ...over });

  beforeEach(() => {
    prisma.regularizationRequest.findUnique.mockResolvedValue(pending());
    prisma.regularizationRequest.updateMany.mockResolvedValue({ count: 1 });
    prisma.regularizationRequest.findUniqueOrThrow.mockResolvedValue(requestRow({ status: "APPROVED" }));
    prisma.shift.findFirst.mockResolvedValue(shift);
    prisma.attendance.upsert.mockResolvedValue({ id: "a1", shiftId: null });
    prisma.attendanceSession.findMany.mockResolvedValue([]);
    prisma.attendanceSession.createMany.mockResolvedValue({ count: 1 });
    prisma.attendanceSession.deleteMany.mockResolvedValue({ count: 0 });
    prisma.attendance.update.mockResolvedValue({});
  });

  describe("authorisation and validation", () => {
    it("requires authentication", async () => {
      expect(await codeOf(review({ id: "r1", approve: true }, null))).toBe("UNAUTHENTICATED");
    });

    it("is closed to plain employees", async () => {
      expect(await codeOf(review({ id: "r1", approve: true }, "EMPLOYEE"))).toBe("FORBIDDEN");
    });

    it("requires a boolean approve flag", async () => {
      expect(await codeOf(review({ id: "r1" }))).toBe("BAD_USER_INPUT");
    });

    it("requires a note when rejecting", async () => {
      const err = await failure(review({ id: "r1", approve: false }));
      expect(err.extensions.code).toBe("BAD_USER_INPUT");
      expect(err.message).toMatch(/note is required/i);
      expect(prisma.$transaction).not.toHaveBeenCalled();
    });

    it("rejects notes shorter than 3 characters", async () => {
      expect(await codeOf(review({ id: "r1", approve: false, note: "no" }))).toBe("BAD_USER_INPUT");
    });

    it("reports a missing request", async () => {
      prisma.regularizationRequest.findUnique.mockResolvedValue(null);
      expect((await failure(review({ id: "r1", approve: true }))).message).toMatch(/not found/i);
    });

    it.each(["APPROVED", "REJECTED", "CANCELLED"])("refuses an already %s request", async (status) => {
      prisma.regularizationRequest.findUnique.mockResolvedValue(pending({ status }));
      expect((await failure(review({ id: "r1", approve: true }))).message).toMatch(/already been reviewed/i);
      expect(prisma.regularizationRequest.updateMany).not.toHaveBeenCalled();
    });

    it("forbids reviewing your own request, even as HR", async () => {
      prisma.regularizationRequest.findUnique.mockResolvedValue(pending({ employeeId: "hr1" }));
      expect(await codeOf(review({ id: "r1", approve: true }))).toBe("FORBIDDEN");
      expect(prisma.regularizationRequest.updateMany).not.toHaveBeenCalled();
    });

    it("forbids a manager from reviewing someone else's report", async () => {
      expect(await codeOf(review({ id: "r1", approve: true }, "MANAGER", { viewerEmployeeId: "other-mgr" }))).toBe("FORBIDDEN");
    });

    it("forbids a manager without an employee profile", async () => {
      expect(await codeOf(review({ id: "r1", approve: true }, "MANAGER", { viewerEmployeeId: null }))).toBe("FORBIDDEN");
    });

    it("lets the employee's manager review", async () => {
      await expect(review({ id: "r1", approve: true }, "MANAGER", { viewerEmployeeId: "mgr" })).resolves.toBeDefined();
    });

    it.each(["HR", "ADMIN", "SUPER_ADMIN"])("lets %s review anyone's request", async (role) => {
      await expect(review({ id: "r1", approve: true }, role)).resolves.toBeDefined();
    });

    it("fails when another reviewer claimed the request first", async () => {
      prisma.regularizationRequest.updateMany.mockResolvedValue({ count: 0 });
      expect((await failure(review({ id: "r1", approve: true }))).message).toMatch(/already been reviewed/i);
      expect(prisma.attendance.upsert).not.toHaveBeenCalled();
    });
  });

  describe("rejecting", () => {
    it("records the reviewer and note without touching attendance", async () => {
      await review({ id: "r1", approve: false, note: "  Not valid  " }, "HR", { userId: "hr-user", viewerEmployeeId: "hr1" });

      expect(prisma.regularizationRequest.updateMany).toHaveBeenCalledWith({
        where: { id: "r1", status: "PENDING" },
        data: { status: "REJECTED", reviewedById: "hr1", reviewedAt: new Date(NOW), reviewNote: "Not valid" },
      });
      expect(prisma.attendance.upsert).not.toHaveBeenCalled();
      expect(prisma.attendanceSession.createMany).not.toHaveBeenCalled();
      expect(vi.mocked(notify).mock.calls[0][1]).toEqual(expect.objectContaining({
        type: "REGULARIZATION_REJECTED", recipientIds: ["e1"], body: expect.stringContaining("Not valid"),
      }));
      expect(prisma.auditLog.create.mock.calls[0][0].data).toMatchObject({
        actorId: "hr-user",
        action: "regularization.reject",
        entityId: "r1",
        changes: { note: "Not valid" },
      });
    });
  });

  describe("approving", () => {
    it("claims the request as APPROVED and audits it", async () => {
      await review({ id: "r1", approve: true, note: "okay" }, "HR", { userId: "hr-user", viewerEmployeeId: "hr1" });

      expect(prisma.regularizationRequest.updateMany.mock.calls[0][0].data).toMatchObject({
        status: "APPROVED",
        reviewedById: "hr1",
        reviewNote: "okay",
      });
      expect(prisma.auditLog.create.mock.calls[0][0].data.action).toBe("regularization.approve");
      expect(notify).not.toHaveBeenCalled();
      expect(vi.mocked(publishNotificationRefresh).mock.calls[0][1]).toEqual(["e1"]);
    });

    it("stores a null reviewer for HR accounts without an employee profile", async () => {
      await review({ id: "r1", approve: true }, "HR", { viewerEmployeeId: null });
      expect(prisma.regularizationRequest.updateMany.mock.calls[0][0].data).toMatchObject({
        reviewedById: null,
        reviewNote: null,
      });
    });

    it("creates REGULARIZATION sessions from the requested entries and recomputes the day", async () => {
      const entries = [entry("2026-10-27T04:00:00.000Z", "2026-10-27T08:00:00.000Z"), entry("2026-10-27T09:00:00.000Z", "2026-10-27T13:00:00.000Z")];
      prisma.regularizationRequest.findUnique.mockResolvedValue(pending({ entries }));
      prisma.attendanceSession.findMany
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce(entries.map((e) => ({ clockIn: new Date(e.clockIn), clockOut: new Date(e.clockOut) })));

      await review({ id: "r1", approve: true });

      expect(prisma.attendance.upsert).toHaveBeenCalledWith({
        where: { employeeId_date: { employeeId: "e1", date: new Date("2026-10-27T00:00:00Z") } },
        create: { employeeId: "e1", date: new Date("2026-10-27T00:00:00Z"), shiftId: "sh1", status: "ABSENT" },
        update: {},
      });
      expect(prisma.attendanceSession.createMany.mock.calls[0][0].data).toEqual(
        entries.map((e) => ({
          attendanceId: "a1",
          employeeId: "e1",
          clockIn: new Date(e.clockIn),
          clockOut: new Date(e.clockOut),
          source: "REGULARIZATION",
        })),
      );
      expect(prisma.attendance.update).toHaveBeenCalledWith({
        where: { id: "a1" },
        data: { workMinutes: 480, status: "PRESENT", shiftId: "sh1" },
      });
    });

    it("keeps an existing attendance shift", async () => {
      prisma.attendance.upsert.mockResolvedValue({ id: "a1", shiftId: "kept" });
      prisma.attendanceSession.findMany.mockResolvedValue([]);
      await review({ id: "r1", approve: true });
      expect(prisma.attendance.update.mock.calls[0][0].data.shiftId).toBe("kept");
    });

    it("uses the employee's own shift when assigned", async () => {
      prisma.regularizationRequest.findUnique.mockResolvedValue(
        pending({ employee: { managerId: "mgr", shiftId: "night" } }),
      );
      prisma.shift.findUnique.mockResolvedValue({ ...shift, id: "night" });

      await review({ id: "r1", approve: true });

      expect(prisma.shift.findFirst).not.toHaveBeenCalled();
      expect(prisma.attendance.upsert.mock.calls[0][0].create.shiftId).toBe("night");
    });

    it("fails when no shift can be resolved", async () => {
      prisma.shift.findFirst.mockResolvedValue(null);
      expect((await failure(review({ id: "r1", approve: true }))).message).toMatch(/default shift/i);
    });

    it("replaces existing sessions that overlap a requested log but keeps others", async () => {
      prisma.attendanceSession.findMany.mockResolvedValue([
        { id: "overlap", clockIn: new Date("2026-10-27T05:00:00Z"), clockOut: new Date("2026-10-27T06:00:00Z") },
        { id: "evening", clockIn: new Date("2026-10-27T14:00:00Z"), clockOut: new Date("2026-10-27T15:00:00Z") },
      ]);

      await review({ id: "r1", approve: true });

      expect(prisma.attendanceSession.deleteMany).toHaveBeenCalledWith({ where: { id: { in: ["overlap"] } } });
    });

    it("does not delete anything when sessions only touch the boundary", async () => {
      prisma.attendanceSession.findMany.mockResolvedValue([
        { id: "adjacent", clockIn: new Date("2026-10-27T12:00:00Z"), clockOut: new Date("2026-10-27T13:00:00Z") },
      ]);
      await review({ id: "r1", approve: true });
      expect(prisma.attendanceSession.deleteMany).not.toHaveBeenCalled();
    });

    it("replaces a session forgotten open on a past day", async () => {
      prisma.attendanceSession.findMany.mockResolvedValue([
        { id: "forgot", clockIn: new Date("2026-10-27T20:00:00Z"), clockOut: null },
      ]);
      await review({ id: "r1", approve: true });
      expect(prisma.attendanceSession.deleteMany).toHaveBeenCalledWith({ where: { id: { in: ["forgot"] } } });
    });

    it("refuses while the employee is still clocked in today", async () => {
      prisma.regularizationRequest.findUnique.mockResolvedValue(
        pending({ date: new Date("2026-10-28T00:00:00Z"), clockIn: new Date("2026-10-28T04:00:00Z"), clockOut: new Date("2026-10-28T08:00:00Z") }),
      );
      prisma.attendanceSession.findMany.mockResolvedValue([
        { id: "live", clockIn: new Date("2026-10-28T09:00:00Z"), clockOut: null },
      ]);

      expect((await failure(review({ id: "r1", approve: true }))).message).toMatch(/clock out first/i);
      expect(prisma.attendanceSession.createMany).not.toHaveBeenCalled();
    });

    it("derives a HALF_DAY status from a short regularized day", async () => {
      prisma.attendanceSession.findMany
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([{ clockIn: new Date("2026-10-27T04:00:00Z"), clockOut: new Date("2026-10-27T08:30:00Z") }]);

      await review({ id: "r1", approve: true });

      expect(prisma.attendance.update.mock.calls[0][0].data).toMatchObject({ workMinutes: 270, status: "HALF_DAY" });
    });
  });
});
