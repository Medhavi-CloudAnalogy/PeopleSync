import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { leaveResolvers } from "../../../../src/graphql/resolvers/leave/leave.resolver";
import { notify, publishNotificationRefresh } from "../../../../src/utils/notifications";
import { balanceRow, d, failure, FIXED_NOW, leaveTypeRow, makeCtx, requestRow } from "../../../helpers/leave-fixtures";

vi.mock("../../../../src/utils/notifications", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../../../src/utils/notifications")>()),
  notify: vi.fn(async () => 0),
  managerOf: vi.fn(async () => null),
  hrRecipients: vi.fn(async () => []),
  submissionRecipients: vi.fn(async () => []),
  reviewerNotificationRecipients: vi.fn(async () => ["m1"]),
  publishNotificationRefresh: vi.fn(async () => undefined),
}));

const prisma = {
  leaveType: { findMany: vi.fn(), findUnique: vi.fn(), create: vi.fn(), update: vi.fn() },
  leaveBalance: { count: vi.fn(), findMany: vi.fn(), update: vi.fn(), createMany: vi.fn() },
  leaveRequest: {
    findMany: vi.fn(),
    findUnique: vi.fn(),
    findUniqueOrThrow: vi.fn(),
    create: vi.fn(),
    updateMany: vi.fn(),
    count: vi.fn(),
    aggregate: vi.fn(),
    groupBy: vi.fn(),
  },
  regularizationRequest: { count: vi.fn() },
  employee: { findUnique: vi.fn(), findMany: vi.fn() },
  company: { findFirst: vi.fn() },
  attendance: { deleteMany: vi.fn(), upsert: vi.fn() },
  auditLog: { create: vi.fn(), findMany: vi.fn() },
  $transaction: vi.fn(),
};

type Resolver = (...a: unknown[]) => Promise<any>;

const query = (name: keyof typeof leaveResolvers.Query, role: string | null, args: unknown = {}, viewer: string | null = "e1") =>
  (leaveResolvers.Query[name] as Resolver)(null, args, makeCtx(prisma, role, viewer));

const mutate = (name: keyof typeof leaveResolvers.Mutation, role: string | null, args: unknown = {}, viewer: string | null = "e1") =>
  (leaveResolvers.Mutation[name] as Resolver)(null, args, makeCtx(prisma, role, viewer));

const code = async (p: Promise<unknown>) => (await failure(p)).extensions.code;

const resetAll = () => {
  for (const [key, group] of Object.entries(prisma)) {
    if (key === "$transaction") continue;
    for (const fn of Object.values(group as Record<string, ReturnType<typeof vi.fn>>)) fn.mockReset();
  }
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(FIXED_NOW);
  resetAll();
  prisma.$transaction.mockReset().mockImplementation(async (arg: unknown) =>
    Array.isArray(arg) ? Promise.all(arg) : (arg as (tx: unknown) => unknown)(prisma),
  );
  prisma.company.findFirst.mockResolvedValue({ timezone: "UTC" });
  prisma.leaveType.findMany.mockResolvedValue([leaveTypeRow()]);
  prisma.leaveBalance.count.mockResolvedValue(3);
  prisma.leaveBalance.findMany.mockResolvedValue([balanceRow()]);
  prisma.leaveRequest.findMany.mockResolvedValue([]);
  prisma.leaveRequest.count.mockResolvedValue(0);
  prisma.leaveRequest.groupBy.mockResolvedValue([]);
  prisma.leaveRequest.aggregate.mockResolvedValue({ _sum: { days: null } });
  prisma.auditLog.create.mockResolvedValue({});
  prisma.auditLog.findMany.mockResolvedValue([]);
});

afterEach(() => {
  vi.useRealTimers();
});

describe("leaveTypes", () => {
  it("requires authentication", async () => {
    expect(await code(query("leaveTypes", null))).toBe("UNAUTHENTICATED");
  });

  it("lists only active types by default, ordered by name", async () => {
    await query("leaveTypes", "EMPLOYEE");

    expect(prisma.leaveType.findMany).toHaveBeenCalledWith({ where: { isActive: true }, orderBy: { name: "asc" } });
  });

  it("includes inactive types on request", async () => {
    await query("leaveTypes", "HR", { includeInactive: true });

    expect(prisma.leaveType.findMany).toHaveBeenCalledWith({ where: undefined, orderBy: { name: "asc" } });
  });

  it("converts decimal columns to plain numbers", async () => {
    prisma.leaveType.findMany.mockResolvedValue([
      leaveTypeRow({ annualQuota: { toString: () => "7.5", valueOf: () => 7.5 }, maxCarryForward: 3 }),
      leaveTypeRow({ id: "lt2", maxCarryForward: null }),
    ]);

    const [a, b] = await query("leaveTypes", "EMPLOYEE");

    expect(a.annualQuota).toBe(7.5);
    expect(a.maxCarryForward).toBe(3);
    expect(b.maxCarryForward).toBeNull();
  });
});

describe("myLeaveGender", () => {
  it("requires authentication", async () => {
    expect(await code(query("myLeaveGender", null))).toBe("UNAUTHENTICATED");
  });

  it("is forbidden without a linked employee profile", async () => {
    expect(await code(query("myLeaveGender", "EMPLOYEE", {}, null))).toBe("FORBIDDEN");
  });

  it("returns the viewer's gender", async () => {
    prisma.employee.findUnique.mockResolvedValue({ gender: "FEMALE" });

    expect(await query("myLeaveGender", "EMPLOYEE")).toBe("FEMALE");
    expect(prisma.employee.findUnique).toHaveBeenCalledWith({ where: { id: "e1" }, select: { gender: true } });
  });

  it("returns null when gender is unset or the employee row is gone", async () => {
    prisma.employee.findUnique.mockResolvedValueOnce({ gender: null }).mockResolvedValueOnce(null);

    expect(await query("myLeaveGender", "EMPLOYEE")).toBeNull();
    expect(await query("myLeaveGender", "EMPLOYEE")).toBeNull();
  });
});

describe("myLeaveBalances", () => {
  it("requires authentication and an employee profile", async () => {
    expect(await code(query("myLeaveBalances", null))).toBe("UNAUTHENTICATED");
    expect(await code(query("myLeaveBalances", "EMPLOYEE", {}, null))).toBe("FORBIDDEN");
  });

  it("rejects an out-of-range year", async () => {
    expect(await code(query("myLeaveBalances", "EMPLOYEE", { year: 1999 }))).toBe("BAD_USER_INPUT");
    expect(await code(query("myLeaveBalances", "EMPLOYEE", { year: 2026.5 }))).toBe("BAD_USER_INPUT");
  });

  it("defaults to the current year and combines allocation, carry-over, used and pending", async () => {
    prisma.leaveBalance.findMany.mockResolvedValue([balanceRow({ allocated: 12, carriedOver: 2, used: 3 })]);
    prisma.leaveRequest.groupBy.mockResolvedValue([{ leaveTypeId: "lt1", _sum: { days: 1.5 } }]);

    const [row] = await query("myLeaveBalances", "EMPLOYEE");

    expect(row).toMatchObject({
      year: 2026,
      annualQuota: 12,
      accruedSoFar: 12,
      allocated: 12,
      carriedOver: 2,
      used: 3,
      pending: 1.5,
      available: 9.5,
    });
    expect(prisma.leaveBalance.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { employeeId: "e1", year: 2026, leaveType: { isActive: true } } }),
    );
  });

  it("only releases monthly-accrual days earned so far this year", async () => {
    const monthly = leaveTypeRow({ accrual: "MONTHLY" });
    prisma.leaveBalance.findMany.mockResolvedValue([balanceRow({ allocated: 12, used: 1, leaveType: monthly })]);

    const [row] = await query("myLeaveBalances", "EMPLOYEE");

    expect(row.accruedSoFar).toBe(6); // June = 6/12
    expect(row.available).toBe(5);
  });

  it("treats a past year as fully accrued", async () => {
    const monthly = leaveTypeRow({ accrual: "MONTHLY" });
    prisma.leaveBalance.findMany.mockResolvedValue([balanceRow({ year: 2025, leaveType: monthly })]);

    const [row] = await query("myLeaveBalances", "EMPLOYEE", { year: 2025 });

    expect(row.accruedSoFar).toBe(12);
  });

  it("does not auto-allocate for a past year", async () => {
    await query("myLeaveBalances", "EMPLOYEE", { year: 2025 });

    expect(prisma.leaveBalance.count).not.toHaveBeenCalled();
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it("auto-allocates the current year when the employee has no balances yet", async () => {
    prisma.leaveBalance.count.mockResolvedValue(0);
    prisma.employee.findUnique.mockResolvedValue({ gender: "FEMALE", status: "ACTIVE" });
    prisma.leaveBalance.createMany.mockResolvedValue({ count: 1 });

    await query("myLeaveBalances", "EMPLOYEE");

    expect(prisma.leaveBalance.createMany).toHaveBeenCalledTimes(1);
    expect(prisma.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ actorId: "u1", action: "leave_balance.auto_allocate" }),
    });
  });

  it("leaves existing balances alone", async () => {
    await query("myLeaveBalances", "EMPLOYEE");

    expect(prisma.leaveBalance.createMany).not.toHaveBeenCalled();
  });
});

describe("employeeLeaveBalances", () => {
  const args = { employeeId: "e9" };

  it("requires authentication", async () => {
    expect(await code(query("employeeLeaveBalances", null, args))).toBe("UNAUTHENTICATED");
  });

  it("validates the arguments", async () => {
    expect(await code(query("employeeLeaveBalances", "HR", { employeeId: "" }))).toBe("BAD_USER_INPUT");
  });

  it.each(["SUPER_ADMIN", "ADMIN", "HR"])("lets %s view anyone's balances without an ownership lookup", async (role) => {
    await query("employeeLeaveBalances", role, args, null);

    expect(prisma.employee.findUnique).not.toHaveBeenCalled();
    expect(prisma.leaveBalance.findMany).toHaveBeenCalled();
  });

  it("lets an employee view their own balances", async () => {
    await query("employeeLeaveBalances", "EMPLOYEE", { employeeId: "e1" });

    expect(prisma.employee.findUnique).not.toHaveBeenCalled();
    expect(prisma.leaveBalance.findMany).toHaveBeenCalled();
  });

  it("lets a manager view a direct report's balances", async () => {
    prisma.employee.findUnique.mockResolvedValue({ managerId: "m1" });

    await query("employeeLeaveBalances", "MANAGER", args, "m1");

    expect(prisma.leaveBalance.findMany).toHaveBeenCalled();
  });

  it("forbids viewing someone who is not a direct report", async () => {
    prisma.employee.findUnique.mockResolvedValue({ managerId: "someone-else" });

    expect(await code(query("employeeLeaveBalances", "MANAGER", args, "m1"))).toBe("FORBIDDEN");
    expect(prisma.leaveBalance.findMany).not.toHaveBeenCalled();
  });

  it("reports NOT_FOUND for an unknown employee", async () => {
    prisma.employee.findUnique.mockResolvedValue(null);

    expect(await code(query("employeeLeaveBalances", "MANAGER", args, "m1"))).toBe("NOT_FOUND");
  });

  it("honours the requested year", async () => {
    await query("employeeLeaveBalances", "HR", { employeeId: "e9", year: 2025 });

    expect(prisma.leaveBalance.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { employeeId: "e9", year: 2025, leaveType: { isActive: true } } }),
    );
  });
});

describe("myLeaveRequests", () => {
  it("requires authentication and a profile", async () => {
    expect(await code(query("myLeaveRequests", null))).toBe("UNAUTHENTICATED");
    expect(await code(query("myLeaveRequests", "EMPLOYEE", {}, null))).toBe("FORBIDDEN");
  });

  it("rejects an invalid status or page size", async () => {
    expect(await code(query("myLeaveRequests", "EMPLOYEE", { status: "DONE" }))).toBe("BAD_USER_INPUT");
    expect(await code(query("myLeaveRequests", "EMPLOYEE", { pageSize: 101 }))).toBe("BAD_USER_INPUT");
    expect(await code(query("myLeaveRequests", "EMPLOYEE", { page: 0 }))).toBe("BAD_USER_INPUT");
  });

  it("scopes to the viewer and paginates newest first", async () => {
    prisma.leaveRequest.findMany.mockResolvedValue([requestRow()]);
    prisma.leaveRequest.count.mockResolvedValue(41);

    const page = await query("myLeaveRequests", "EMPLOYEE", { page: 3, pageSize: 10 });

    expect(prisma.leaveRequest.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { AND: [{ employeeId: "e1" }] },
        orderBy: { createdAt: "desc" },
        skip: 20,
        take: 10,
      }),
    );
    expect(page).toMatchObject({ total: 41, page: 3, pageSize: 10 });
    expect(page.items).toHaveLength(1);
  });

  it("applies status and year filters", async () => {
    await query("myLeaveRequests", "EMPLOYEE", { status: "APPROVED", year: 2026 });

    expect(prisma.leaveRequest.findMany.mock.calls[0][0].where).toEqual({
      AND: [{ employeeId: "e1", status: "APPROVED", fromDate: { gte: d("2026-01-01"), lte: d("2026-12-31") } }],
    });
  });

  it("adds a case-insensitive search across reason, type and employee names", async () => {
    await query("myLeaveRequests", "EMPLOYEE", { search: "  trip " });

    const filters = prisma.leaveRequest.findMany.mock.calls[0][0].where.AND;
    expect(filters).toHaveLength(2);
    expect(filters[1].OR).toHaveLength(5);
    expect(filters[1].OR[0]).toEqual({ reason: { contains: "trip", mode: "insensitive" } });
  });

  it("maps rows to DTOs with ISO dates and numeric days", async () => {
    prisma.leaveRequest.findMany.mockResolvedValue([
      requestRow({ days: 3, reviewedAt: new Date("2026-06-02T10:00:00.000Z"), status: "APPROVED" }),
    ]);

    const { items } = await query("myLeaveRequests", "EMPLOYEE");

    expect(items[0]).toMatchObject({
      id: "r1",
      fromDate: "2026-06-15",
      toDate: "2026-06-17",
      days: 3,
      reviewedAt: "2026-06-02T10:00:00.000Z",
      createdAt: "2026-06-01T00:00:00.000Z",
      cancelledAt: null,
    });
  });

  it("falls back to the audit log for the reviewer of approved requests with no reviewer link", async () => {
    const reviewer = { id: "m1", employeeCode: "M1", firstName: "Mo", lastName: "Ng" };
    prisma.leaveRequest.findMany.mockResolvedValue([requestRow({ status: "APPROVED" })]);
    prisma.auditLog.findMany.mockResolvedValue([
      { entityId: "r1", actor: { employee: reviewer } },
      { entityId: "r1", actor: { employee: { ...reviewer, id: "older" } } },
    ]);

    const { items } = await query("myLeaveRequests", "EMPLOYEE");

    expect(items[0].reviewedBy).toEqual(reviewer);
    expect(prisma.auditLog.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { entity: "LeaveRequest", entityId: { in: ["r1"] }, action: { in: ["leave.approve", "leave.reject"] } },
      }),
    );
  });

  it("falls back to the employee's manager when neither reviewer nor audit is known", async () => {
    const manager = { id: "m1", employeeCode: "M1", firstName: "Mo", lastName: "Ng" };
    prisma.leaveRequest.findMany.mockResolvedValue([
      requestRow({ status: "REJECTED", employee: { ...requestRow().employee, manager } }),
    ]);

    const { items } = await query("myLeaveRequests", "EMPLOYEE");

    expect(items[0].reviewedBy).toEqual(manager);
  });

  it("does not query the audit log for pending requests and shows no reviewer", async () => {
    prisma.leaveRequest.findMany.mockResolvedValue([requestRow()]);

    const { items } = await query("myLeaveRequests", "EMPLOYEE");

    expect(prisma.auditLog.findMany).not.toHaveBeenCalled();
    expect(items[0].reviewedBy).toBeNull();
  });
});

describe("pendingLeaveApprovals", () => {
  it("requires authentication", async () => {
    expect(await code(query("pendingLeaveApprovals", null))).toBe("UNAUTHENTICATED");
  });

  it.each(["SUPER_ADMIN", "ADMIN", "HR"])("shows %s pending requests plus manager rejections they can override", async (role) => {
    await query("pendingLeaveApprovals", role);

    expect(prisma.leaveRequest.findMany.mock.calls[0][0].where.AND[0]).toEqual({
      OR: [
        { status: "PENDING" },
        { status: "REJECTED", reviewedBy: { is: { user: { is: { role: "MANAGER" } } } } },
      ],
    });
  });

  it("limits managers to pending requests from direct reports", async () => {
    await query("pendingLeaveApprovals", "MANAGER", {}, "m1");

    expect(prisma.leaveRequest.findMany.mock.calls[0][0].where.AND[0]).toEqual({
      status: "PENDING",
      employee: { managerId: "m1" },
    });
  });

  it("is forbidden for a non-privileged user without an employee profile", async () => {
    expect(await code(query("pendingLeaveApprovals", "MANAGER", {}, null))).toBe("FORBIDDEN");
  });

  it("validates paging arguments", async () => {
    expect(await code(query("pendingLeaveApprovals", "HR", { pageSize: 0 }))).toBe("BAD_USER_INPUT");
  });
});

describe("leaveQueue", () => {
  const where = () => prisma.leaveRequest.findMany.mock.calls[0][0].where.AND[0];

  it("requires authentication and validates the status", async () => {
    expect(await code(query("leaveQueue", null))).toBe("UNAUTHENTICATED");
    expect(await code(query("leaveQueue", "HR", { status: "NOPE" }))).toBe("BAD_USER_INPUT");
  });

  it("defaults privileged users to pending plus manager rejections", async () => {
    await query("leaveQueue", "HR");

    expect(where().OR[0]).toEqual({ status: "PENDING" });
  });

  it("defaults managers to their reports' pending requests", async () => {
    await query("leaveQueue", "MANAGER", {}, "m1");

    expect(where()).toEqual({ status: "PENDING", employee: { managerId: "m1" } });
  });

  it("lets privileged users filter by any status across the organisation", async () => {
    await query("leaveQueue", "ADMIN", { status: "APPROVED" });

    expect(where()).toEqual({ status: "APPROVED" });
  });

  it("restricts a manager's status filter to direct reports", async () => {
    await query("leaveQueue", "MANAGER", { status: "REJECTED" }, "m1");

    expect(where()).toEqual({ status: "REJECTED", employee: { managerId: "m1" } });
  });

  it("forbids a manager's status filter without an employee profile", async () => {
    expect(await code(query("leaveQueue", "MANAGER", { status: "APPROVED" }, null))).toBe("FORBIDDEN");
  });
});

describe("leaveCalendar", () => {
  const range = { from: "2026-06-01", to: "2026-06-30" };

  it("requires authentication", async () => {
    expect(await code(query("leaveCalendar", null, range))).toBe("UNAUTHENTICATED");
  });

  it("rejects malformed dates and unknown scopes", async () => {
    expect(await code(query("leaveCalendar", "HR", { from: "06/01/2026", to: "2026-06-30" }))).toBe("BAD_USER_INPUT");
    expect(await code(query("leaveCalendar", "HR", { ...range, scope: "ALL" }))).toBe("BAD_USER_INPUT");
  });

  it("rejects an end date before the start date", async () => {
    expect(await code(query("leaveCalendar", "HR", { from: "2026-06-30", to: "2026-06-01" }))).toBe("BAD_USER_INPUT");
  });

  it("returns approved leave overlapping the range, ordered by start date", async () => {
    await query("leaveCalendar", "HR", range);

    expect(prisma.leaveRequest.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { status: "APPROVED", fromDate: { lte: d("2026-06-30") }, toDate: { gte: d("2026-06-01") } },
        orderBy: { fromDate: "asc" },
      }),
    );
  });

  it("limits the MINE scope to the viewer", async () => {
    await query("leaveCalendar", "EMPLOYEE", { ...range, scope: "MINE" });

    expect(prisma.leaveRequest.findMany.mock.calls[0][0].where.employeeId).toBe("e1");
  });

  it("limits the TEAM scope to the viewer and their reports", async () => {
    await query("leaveCalendar", "MANAGER", { ...range, scope: "TEAM" }, "m1");

    expect(prisma.leaveRequest.findMany.mock.calls[0][0].where.employee).toEqual({
      OR: [{ id: "m1" }, { managerId: "m1" }],
    });
  });

  it("requires a profile for MINE and TEAM scopes but not for ORG", async () => {
    expect(await code(query("leaveCalendar", "EMPLOYEE", { ...range, scope: "MINE" }, null))).toBe("FORBIDDEN");
    expect(await code(query("leaveCalendar", "EMPLOYEE", { ...range, scope: "TEAM" }, null))).toBe("FORBIDDEN");
    await expect(query("leaveCalendar", "EMPLOYEE", { ...range, scope: "ORG" }, null)).resolves.toEqual([]);
  });

  it("hides other people's reasons from regular employees but shows their own", async () => {
    prisma.leaveRequest.findMany.mockResolvedValue([
      requestRow({ id: "mine", employeeId: "e1", reason: "Dentist" }),
      requestRow({ id: "theirs", employeeId: "e2", reason: "Surgery" }),
    ]);

    const rows = await query("leaveCalendar", "EMPLOYEE", range);

    expect(rows.map((r: { reason: string }) => r.reason)).toEqual(["Dentist", ""]);
  });

  it("shows every reason to HR", async () => {
    prisma.leaveRequest.findMany.mockResolvedValue([requestRow({ employeeId: "e2", reason: "Surgery" })]);

    const rows = await query("leaveCalendar", "HR", range);

    expect(rows[0].reason).toBe("Surgery");
  });
});

describe("onLeaveToday", () => {
  it("requires authentication", async () => {
    expect(await code(query("onLeaveToday", null))).toBe("UNAUTHENTICATED");
  });

  it("lists approved leave covering today in the company timezone", async () => {
    prisma.company.findFirst.mockResolvedValue({ timezone: "UTC" });
    const employee = { id: "e2", employeeCode: "E2", firstName: "Bo", lastName: "Li" };
    prisma.leaveRequest.findMany.mockResolvedValue([
      { halfDay: "FIRST_HALF", leaveType: { name: "Casual Leave" }, employee },
    ]);

    const rows = await query("onLeaveToday", "EMPLOYEE");

    expect(rows).toEqual([{ employee, leaveType: "Casual Leave", halfDay: "FIRST_HALF" }]);
    expect(prisma.leaveRequest.findMany.mock.calls[0][0].where).toEqual({
      status: "APPROVED",
      fromDate: { lte: d("2026-06-10") },
      toDate: { gte: d("2026-06-10") },
    });
  });

  it("uses the company timezone to decide what 'today' is", async () => {
    vi.setSystemTime(new Date("2026-06-10T20:00:00.000Z"));
    prisma.company.findFirst.mockResolvedValue({ timezone: "Asia/Kolkata" }); // already 11 June there

    await query("onLeaveToday", "EMPLOYEE");

    expect(prisma.leaveRequest.findMany.mock.calls[0][0].where.fromDate).toEqual({ lte: d("2026-06-11") });
  });

  it("defaults to Asia/Kolkata when no company is configured", async () => {
    vi.setSystemTime(new Date("2026-06-10T20:00:00.000Z"));
    prisma.company.findFirst.mockResolvedValue(null);

    await query("onLeaveToday", "EMPLOYEE");

    expect(prisma.leaveRequest.findMany.mock.calls[0][0].where.fromDate).toEqual({ lte: d("2026-06-11") });
  });
});

describe("pendingApprovalsCount", () => {
  it("requires authentication", async () => {
    expect(await code(query("pendingApprovalsCount", null))).toBe("UNAUTHENTICATED");
  });

  it("adds pending leave and regularization requests for approvers", async () => {
    prisma.leaveRequest.count.mockResolvedValue(2);
    prisma.regularizationRequest.count.mockResolvedValue(5);

    expect(await query("pendingApprovalsCount", "MANAGER", {}, "m1")).toBe(7);
  });

  it("is zero for regular employees", async () => {
    expect(await query("pendingApprovalsCount", "EMPLOYEE")).toBe(0);
  });
});

describe("createLeaveType", () => {
  const input = { name: "Sick Leave", code: "sl", annualQuota: 10 };

  beforeEach(() => {
    prisma.leaveType.create.mockImplementation(async ({ data }) => leaveTypeRow({ id: "new", ...data }));
  });

  it("requires authentication", async () => {
    expect(await code(mutate("createLeaveType", null, { input }))).toBe("UNAUTHENTICATED");
  });

  it.each(["EMPLOYEE", "MANAGER"])("is forbidden for %s", async (role) => {
    expect(await code(mutate("createLeaveType", role, { input }))).toBe("FORBIDDEN");
    expect(prisma.leaveType.create).not.toHaveBeenCalled();
  });

  it.each([
    ["a one-letter name", { ...input, name: "x" }],
    ["an empty code", { ...input, code: "  " }],
    ["a code over 10 characters", { ...input, code: "ABCDEFGHIJK" }],
    ["a negative quota", { ...input, annualQuota: -1 }],
    ["a quota above 365", { ...input, annualQuota: 366 }],
    ["a fractional consecutive-day limit", { ...input, maxConsecutiveDays: 1.5 }],
    ["an unknown accrual", { ...input, accrual: "WEEKLY" }],
    ["an unknown gender", { ...input, applicableGender: "X" }],
  ])("rejects %s", async (_label, bad) => {
    expect(await code(mutate("createLeaveType", "HR", { input: bad }))).toBe("BAD_USER_INPUT");
    expect(prisma.leaveType.create).not.toHaveBeenCalled();
  });

  it("applies defaults, upper-cases the code and writes an audit entry", async () => {
    const result = await mutate("createLeaveType", "ADMIN", { input });

    const data = prisma.leaveType.create.mock.calls[0][0].data;
    expect(data).toMatchObject({
      name: "Sick Leave",
      code: "SL",
      annualQuota: 10,
      isPaid: true,
      isUnlimited: false,
      accrual: "UPFRONT",
      carryForward: false,
      allowHalfDay: true,
      minNoticeDays: 0,
      isActive: true,
    });
    expect(result).toMatchObject({ id: "new", code: "SL", annualQuota: 10 });
    expect(prisma.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ actorId: "u1", action: "leave_type.create", entity: "LeaveType", entityId: "new" }),
    });
  });

  it("keeps explicit overrides", async () => {
    await mutate("createLeaveType", "HR", {
      input: { ...input, isPaid: false, accrual: "MONTHLY", allowHalfDay: false, isActive: false },
    });

    expect(prisma.leaveType.create.mock.calls[0][0].data).toMatchObject({
      isPaid: false,
      accrual: "MONTHLY",
      allowHalfDay: false,
      isActive: false,
    });
  });

  it("turns a unique-constraint violation into a friendly BAD_USER_INPUT", async () => {
    prisma.leaveType.create.mockRejectedValue({ code: "P2002" });

    expect(await code(mutate("createLeaveType", "HR", { input }))).toBe("BAD_USER_INPUT");
    expect(prisma.auditLog.create).not.toHaveBeenCalled();
  });

  it("rethrows unexpected database errors", async () => {
    prisma.leaveType.create.mockRejectedValue(new Error("boom"));

    await expect(mutate("createLeaveType", "HR", { input })).rejects.toThrow("boom");
  });
});

describe("updateLeaveType", () => {
  beforeEach(() => {
    prisma.leaveType.update.mockImplementation(async ({ data }) => leaveTypeRow(data));
  });

  it("requires authentication and HR-level role", async () => {
    expect(await code(mutate("updateLeaveType", null, { id: "lt1", input: { name: "Ab" } }))).toBe("UNAUTHENTICATED");
    expect(await code(mutate("updateLeaveType", "MANAGER", { id: "lt1", input: { name: "Ab" } }))).toBe("FORBIDDEN");
  });

  it("rejects an empty update and invalid fields", async () => {
    expect(await code(mutate("updateLeaveType", "HR", { id: "lt1", input: {} }))).toBe("BAD_USER_INPUT");
    expect(await code(mutate("updateLeaveType", "HR", { id: "lt1", input: { annualQuota: 999 } }))).toBe("BAD_USER_INPUT");
    expect(await code(mutate("updateLeaveType", "HR", { id: "", input: { name: "Ab" } }))).toBe("BAD_USER_INPUT");
  });

  it("sends only the supplied fields and audits the change", async () => {
    await mutate("updateLeaveType", "HR", { id: "lt1", input: { name: "Sick", code: "s" } });

    expect(prisma.leaveType.update).toHaveBeenCalledWith({ where: { id: "lt1" }, data: { name: "Sick", code: "S" } });
    expect(prisma.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ action: "leave_type.update", entityId: "lt1" }),
    });
  });

  it("ignores null for non-nullable flags but allows clearing nullable limits", async () => {
    await mutate("updateLeaveType", "HR", {
      id: "lt1",
      input: { isPaid: null, accrual: null, maxConsecutiveDays: null, backdatedLimitDays: null, applicableGender: null },
    });

    expect(prisma.leaveType.update.mock.calls[0][0].data).toEqual({
      maxConsecutiveDays: null,
      backdatedLimitDays: null,
      applicableGender: null,
    });
  });

  it("maps P2025 to NOT_FOUND and P2002 to BAD_USER_INPUT", async () => {
    prisma.leaveType.update.mockRejectedValueOnce({ code: "P2025" }).mockRejectedValueOnce({ code: "P2002" });

    expect(await code(mutate("updateLeaveType", "HR", { id: "x", input: { name: "Ab" } }))).toBe("NOT_FOUND");
    expect(await code(mutate("updateLeaveType", "HR", { id: "x", input: { name: "Ab" } }))).toBe("BAD_USER_INPUT");
  });
});

describe("setLeaveTypeActive", () => {
  it("requires authentication and HR-level role", async () => {
    expect(await code(mutate("setLeaveTypeActive", null, { id: "lt1", isActive: false }))).toBe("UNAUTHENTICATED");
    expect(await code(mutate("setLeaveTypeActive", "EMPLOYEE", { id: "lt1", isActive: false }))).toBe("FORBIDDEN");
  });

  it("requires a boolean isActive", async () => {
    expect(await code(mutate("setLeaveTypeActive", "HR", { id: "lt1", isActive: "no" }))).toBe("BAD_USER_INPUT");
  });

  it("toggles the flag and audits it", async () => {
    prisma.leaveType.update.mockResolvedValue(leaveTypeRow({ isActive: false }));

    const result = await mutate("setLeaveTypeActive", "HR", { id: "lt1", isActive: false });

    expect(prisma.leaveType.update).toHaveBeenCalledWith({ where: { id: "lt1" }, data: { isActive: false } });
    expect(result.isActive).toBe(false);
    expect(prisma.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ action: "leave_type.set_active", changes: { isActive: false } }),
    });
  });

  it("reports NOT_FOUND when the type does not exist", async () => {
    prisma.leaveType.update.mockRejectedValue({ code: "P2025" });

    expect(await code(mutate("setLeaveTypeActive", "HR", { id: "x", isActive: true }))).toBe("NOT_FOUND");
  });
});

describe("allocateLeaveBalances", () => {
  it("requires authentication and HR-level role", async () => {
    expect(await code(mutate("allocateLeaveBalances", null, { year: 2026 }))).toBe("UNAUTHENTICATED");
    expect(await code(mutate("allocateLeaveBalances", "MANAGER", { year: 2026 }))).toBe("FORBIDDEN");
  });

  it("validates the year", async () => {
    expect(await code(mutate("allocateLeaveBalances", "HR", {}))).toBe("BAD_USER_INPUT");
    expect(await code(mutate("allocateLeaveBalances", "HR", { year: 2101 }))).toBe("BAD_USER_INPUT");
  });

  it("allocates for active employees, returns the created count and audits it", async () => {
    prisma.employee.findMany.mockResolvedValue([{ id: "e1", gender: null }, { id: "e2", gender: "MALE" }]);
    prisma.leaveBalance.createMany.mockResolvedValue({ count: 2 });

    const created = await mutate("allocateLeaveBalances", "HR", { year: 2027 });

    expect(created).toBe(2);
    expect(prisma.employee.findMany).toHaveBeenCalledWith({ where: { status: "ACTIVE" }, select: { id: true, gender: true } });
    expect(prisma.auditLog.create).toHaveBeenCalledWith({
      data: {
        actorId: "u1",
        action: "leave_balance.allocate",
        entity: "LeaveBalance",
        entityId: "2027",
        changes: { year: 2027, created: 2 },
      },
    });
  });

  it("is a no-op that still audits when there are no active employees", async () => {
    prisma.employee.findMany.mockResolvedValue([]);

    expect(await mutate("allocateLeaveBalances", "ADMIN", { year: 2026 })).toBe(0);
    expect(prisma.leaveBalance.createMany).not.toHaveBeenCalled();
  });
});

describe("applyLeave", () => {
  // 2026-06-15 is a Monday
  const input = { leaveTypeId: "lt1", fromDate: "2026-06-15", toDate: "2026-06-17", reason: "Family trip" };
  const apply = (over: Record<string, unknown> = {}, viewer: string | null = "e1") =>
    mutate("applyLeave", "EMPLOYEE", { input: { ...input, ...over } }, viewer);

  beforeEach(() => {
    prisma.leaveType.findUnique.mockResolvedValue(leaveTypeRow());
    prisma.employee.findUnique.mockResolvedValue({ gender: "FEMALE" });
    prisma.leaveBalance.update.mockResolvedValue(balanceRow());
    prisma.leaveRequest.create.mockImplementation(async ({ data }) => requestRow({ ...data, id: "new" }));
  });

  describe("access and validation", () => {
    it("requires authentication", async () => {
      expect(await code(mutate("applyLeave", null, { input }))).toBe("UNAUTHENTICATED");
    });

    it("is forbidden without an employee profile", async () => {
      expect(await code(apply({}, null))).toBe("FORBIDDEN");
    });

    it.each([
      ["a malformed from date", { fromDate: "15-06-2026" }],
      ["a malformed to date", { toDate: "2026/06/17" }],
      ["a too-short reason", { reason: "ab" }],
      ["a too-long reason", { reason: "x".repeat(501) }],
      ["an unknown half-day value", { halfDay: "MORNING" }],
      ["an empty leave type id", { leaveTypeId: "" }],
    ])("rejects %s", async (_label, over) => {
      expect(await code(apply(over))).toBe("BAD_USER_INPUT");
      expect(prisma.leaveRequest.create).not.toHaveBeenCalled();
    });

    it("rejects an end date before the start date", async () => {
      expect(await code(apply({ fromDate: "2026-06-17", toDate: "2026-06-15" }))).toBe("BAD_USER_INPUT");
    });

    it("rejects a request spanning two calendar years", async () => {
      expect(await code(apply({ fromDate: "2026-12-30", toDate: "2027-01-02" }))).toBe("BAD_USER_INPUT");
    });

    it("rejects a half-day request spanning several days", async () => {
      expect(await code(apply({ halfDay: "FIRST_HALF" }))).toBe("BAD_USER_INPUT");
    });

    it("rejects a range that contains only weekend days", async () => {
      expect(await code(apply({ fromDate: "2026-06-20", toDate: "2026-06-21" }))).toBe("BAD_USER_INPUT");
    });

    it("rejects a half-day on a weekend", async () => {
      expect(await code(apply({ fromDate: "2026-06-20", toDate: "2026-06-20", halfDay: "FIRST_HALF" }))).toBe("BAD_USER_INPUT");
    });
  });

  describe("leave type rules", () => {
    it("rejects an unknown or inactive leave type", async () => {
      prisma.leaveType.findUnique.mockResolvedValueOnce(null);
      expect(await code(apply())).toBe("BAD_USER_INPUT");

      prisma.leaveType.findUnique.mockResolvedValueOnce(leaveTypeRow({ isActive: false }));
      expect(await code(apply())).toBe("BAD_USER_INPUT");
    });

    it("rejects a gender-restricted type for another gender", async () => {
      prisma.leaveType.findUnique.mockResolvedValue(leaveTypeRow({ applicableGender: "FEMALE" }));
      prisma.employee.findUnique.mockResolvedValue({ gender: "MALE" });

      expect(await code(apply())).toBe("BAD_USER_INPUT");
    });

    it("allows a gender-restricted type for a matching employee", async () => {
      prisma.leaveType.findUnique.mockResolvedValue(leaveTypeRow({ applicableGender: "FEMALE" }));

      await expect(apply()).resolves.toMatchObject({ id: "new" });
    });

    it("rejects half-day leave when the type does not allow it", async () => {
      prisma.leaveType.findUnique.mockResolvedValue(leaveTypeRow({ allowHalfDay: false }));

      expect(await code(apply({ toDate: "2026-06-15", halfDay: "FIRST_HALF" }))).toBe("BAD_USER_INPUT");
    });

    it("enforces the maximum consecutive days", async () => {
      prisma.leaveType.findUnique.mockResolvedValue(leaveTypeRow({ maxConsecutiveDays: 2 }));

      expect(await code(apply())).toBe("BAD_USER_INPUT"); // 3 working days
    });

    it("allows exactly the maximum consecutive days", async () => {
      prisma.leaveType.findUnique.mockResolvedValue(leaveTypeRow({ maxConsecutiveDays: 3 }));

      await expect(apply()).resolves.toMatchObject({ id: "new" });
    });

    it("enforces the minimum notice", async () => {
      prisma.leaveType.findUnique.mockResolvedValue(leaveTypeRow({ minNoticeDays: 7 })); // only 5 days away

      const err = await failure(apply());

      expect(err.extensions.code).toBe("BAD_USER_INPUT");
      expect(err.message).toMatch(/7 day/);
    });

    it("accepts leave that starts exactly at the notice boundary", async () => {
      prisma.leaveType.findUnique.mockResolvedValue(leaveTypeRow({ minNoticeDays: 5 }));

      await expect(apply()).resolves.toMatchObject({ id: "new" });
    });

    it("rejects backdated leave beyond the backdated limit", async () => {
      prisma.leaveType.findUnique.mockResolvedValue(leaveTypeRow({ backdatedLimitDays: 3 }));

      expect(await code(apply({ fromDate: "2026-06-01", toDate: "2026-06-01" }))).toBe("BAD_USER_INPUT");
    });

    // BUG: the minimum-notice check runs first and treats any past date as negative notice,
    // so backdated leave is rejected even when it is within backdatedLimitDays.
    it("accepts backdated leave that is within the backdated limit", async () => {
      prisma.leaveType.findUnique.mockResolvedValue(leaveTypeRow({ backdatedLimitDays: 3 }));

      await expect(apply({ fromDate: "2026-06-09", toDate: "2026-06-09" })).resolves.toMatchObject({ id: "new" });
    });
  });

  describe("balance, overlap and half days", () => {
    it("locks the balance row with a no-op update", async () => {
      await apply();

      expect(prisma.leaveBalance.update).toHaveBeenCalledWith({
        where: { employeeId_leaveTypeId_year: { employeeId: "e1", leaveTypeId: "lt1", year: 2026 } },
        data: { used: { increment: 0 } },
      });
    });

    it("rejects when no balance was allocated for the type", async () => {
      prisma.leaveBalance.update.mockRejectedValue({ code: "P2025" });

      const err = await failure(apply());

      expect(err.extensions.code).toBe("BAD_USER_INPUT");
      expect(err.message).toMatch(/No balance/);
    });

    it("rethrows unexpected errors while locking the balance", async () => {
      prisma.leaveBalance.update.mockRejectedValue(new Error("deadlock"));

      await expect(apply()).rejects.toThrow("deadlock");
    });

    it("rejects dates that overlap an existing pending or approved request", async () => {
      prisma.leaveRequest.findMany.mockResolvedValue([
        { fromDate: d("2026-06-16"), toDate: d("2026-06-18"), halfDay: null },
      ]);

      const err = await failure(apply());

      expect(err.extensions.code).toBe("BAD_USER_INPUT");
      expect(err.message).toMatch(/already have leave/);
      expect(prisma.leaveRequest.findMany).toHaveBeenCalledWith({
        where: {
          employeeId: "e1",
          status: { in: ["PENDING", "APPROVED"] },
          fromDate: { lte: d("2026-06-17") },
          toDate: { gte: d("2026-06-15") },
        },
        select: { fromDate: true, toDate: true, halfDay: true },
      });
    });

    it("lets a request touch an existing one that only overlaps on a weekend", async () => {
      prisma.leaveRequest.findMany.mockResolvedValue([
        { fromDate: d("2026-06-13"), toDate: d("2026-06-14"), halfDay: null },
      ]);

      await expect(apply()).resolves.toMatchObject({ id: "new" });
    });

    it("allows a second half-day on the same day when the halves differ", async () => {
      prisma.leaveRequest.findMany.mockResolvedValue([
        { fromDate: d("2026-06-15"), toDate: d("2026-06-15"), halfDay: "FIRST_HALF" },
      ]);

      await apply({ toDate: "2026-06-15", halfDay: "SECOND_HALF" });

      expect(prisma.leaveRequest.create.mock.calls[0][0].data).toMatchObject({ halfDay: "SECOND_HALF", days: 0.5 });
    });

    it("rejects the same half twice, and a half-day over a full-day leave", async () => {
      prisma.leaveRequest.findMany.mockResolvedValueOnce([
        { fromDate: d("2026-06-15"), toDate: d("2026-06-15"), halfDay: "FIRST_HALF" },
      ]);
      expect(await code(apply({ toDate: "2026-06-15", halfDay: "FIRST_HALF" }))).toBe("BAD_USER_INPUT");

      prisma.leaveRequest.findMany.mockResolvedValueOnce([
        { fromDate: d("2026-06-15"), toDate: d("2026-06-15"), halfDay: null },
      ]);
      expect(await code(apply({ toDate: "2026-06-15", halfDay: "FIRST_HALF" }))).toBe("BAD_USER_INPUT");
    });

    it("rejects requests larger than the available balance and reports what is left", async () => {
      prisma.leaveBalance.update.mockResolvedValue(balanceRow({ allocated: 5, used: 3 }));

      const err = await failure(apply());

      expect(err.extensions.code).toBe("BAD_USER_INPUT");
      expect(err.message).toMatch(/2 day\(s\) available/);
      expect(prisma.leaveRequest.create).not.toHaveBeenCalled();
    });

    it("counts pending requests against the available balance", async () => {
      prisma.leaveRequest.aggregate.mockResolvedValue({ _sum: { days: 10 } });

      const err = await failure(apply());

      expect(err.message).toMatch(/2 day\(s\) available/);
    });

    it("includes carried-over days in the available balance", async () => {
      prisma.leaveBalance.update.mockResolvedValue(balanceRow({ allocated: 1, carriedOver: 2 }));

      await expect(apply()).resolves.toMatchObject({ id: "new" });
    });

    it("accepts a request that uses exactly the remaining balance", async () => {
      prisma.leaveBalance.update.mockResolvedValue(balanceRow({ allocated: 4, used: 1 }));

      await expect(apply()).resolves.toMatchObject({ id: "new" });
    });

    it("only releases monthly-accrued days when checking the balance", async () => {
      prisma.leaveType.findUnique.mockResolvedValue(leaveTypeRow({ accrual: "MONTHLY" }));
      prisma.leaveBalance.update.mockResolvedValue(balanceRow({ allocated: 12 })); // 6 accrued by June

      expect(await code(apply({ fromDate: "2026-06-15", toDate: "2026-06-23" }))).toBe("BAD_USER_INPUT"); // 7 days
      await expect(apply()).resolves.toMatchObject({ id: "new" });
    });

    it("skips the balance check for unlimited leave types", async () => {
      prisma.leaveType.findUnique.mockResolvedValue(leaveTypeRow({ isUnlimited: true }));
      prisma.leaveBalance.update.mockResolvedValue(balanceRow({ allocated: 0 }));

      await expect(apply()).resolves.toMatchObject({ id: "new" });
    });

    it("sums only this type's pending requests for the leave year", async () => {
      await apply();

      expect(prisma.leaveRequest.aggregate).toHaveBeenCalledWith({
        _sum: { days: true },
        where: {
          employeeId: "e1",
          leaveTypeId: "lt1",
          status: "PENDING",
          fromDate: { gte: d("2026-01-01"), lte: d("2026-12-31") },
        },
      });
    });
  });

  describe("on success", () => {
    it("creates a pending request counting only weekdays and audits it", async () => {
      const result = await apply({ fromDate: "2026-06-18", toDate: "2026-06-22" }); // Thu..Mon

      expect(prisma.leaveRequest.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: {
            employeeId: "e1",
            leaveTypeId: "lt1",
            fromDate: d("2026-06-18"),
            toDate: d("2026-06-22"),
            halfDay: null,
            days: 3,
            reason: "Family trip",
          },
        }),
      );
      expect(result).toMatchObject({ id: "new", days: 3, status: "PENDING" });
      expect(notify).toHaveBeenCalledWith(prisma, expect.objectContaining({
        type: "LEAVE_REQUESTED", recipientIds: ["m1"],
      }));
      expect(prisma.auditLog.create).toHaveBeenCalledWith({
        data: {
          actorId: "u1",
          action: "leave.apply",
          entity: "LeaveRequest",
          entityId: "new",
          changes: { leaveTypeId: "lt1", from: "2026-06-18", to: "2026-06-22", days: 3 },
        },
      });
    });

    it("trims the reason", async () => {
      await apply({ reason: "  Wedding  " });

      expect(prisma.leaveRequest.create.mock.calls[0][0].data.reason).toBe("Wedding");
    });

    it("records a half-day as 0.5 days", async () => {
      await apply({ toDate: "2026-06-15", halfDay: "FIRST_HALF" });

      expect(prisma.leaveRequest.create.mock.calls[0][0].data).toMatchObject({ days: 0.5, halfDay: "FIRST_HALF" });
    });

    it("uses the company timezone for the notice calculation", async () => {
      vi.setSystemTime(new Date("2026-06-14T20:00:00.000Z")); // already Monday 15th in Kolkata
      prisma.company.findFirst.mockResolvedValue({ timezone: "Asia/Kolkata" });
      prisma.leaveType.findUnique.mockResolvedValue(leaveTypeRow({ minNoticeDays: 1 }));

      expect(await code(apply())).toBe("BAD_USER_INPUT");
    });
  });
});

describe("cancelLeave", () => {
  const cancel = (args: Record<string, unknown> = {}, viewer: string | null = "e1") =>
    mutate("cancelLeave", "EMPLOYEE", { id: "r1", ...args }, viewer);

  beforeEach(() => {
    prisma.leaveRequest.findUnique.mockResolvedValue(requestRow());
    prisma.leaveRequest.updateMany.mockResolvedValue({ count: 1 });
    prisma.leaveRequest.findUniqueOrThrow.mockResolvedValue(requestRow({ status: "CANCELLED" }));
    prisma.leaveBalance.update.mockResolvedValue({});
    prisma.attendance.deleteMany.mockResolvedValue({ count: 0 });
  });

  it("requires authentication and a profile", async () => {
    expect(await code(mutate("cancelLeave", null, { id: "r1" }))).toBe("UNAUTHENTICATED");
    expect(await code(cancel({}, null))).toBe("FORBIDDEN");
  });

  it("validates the arguments", async () => {
    expect(await code(cancel({ id: "" }))).toBe("BAD_USER_INPUT");
    expect(await code(cancel({ reason: "x".repeat(501) }))).toBe("BAD_USER_INPUT");
  });

  it("reports NOT_FOUND for unknown requests", async () => {
    prisma.leaveRequest.findUnique.mockResolvedValue(null);

    expect(await code(cancel())).toBe("NOT_FOUND");
  });

  it("hides other employees' requests behind NOT_FOUND, even from HR", async () => {
    prisma.leaveRequest.findUnique.mockResolvedValue(requestRow({ employeeId: "e2" }));

    expect(await code(mutate("cancelLeave", "HR", { id: "r1" }))).toBe("NOT_FOUND");
    expect(prisma.leaveRequest.updateMany).not.toHaveBeenCalled();
  });

  it("cancels a pending request without touching balances or attendance", async () => {
    const result = await cancel({ reason: " Plans changed " });

    expect(prisma.leaveRequest.updateMany).toHaveBeenCalledWith({
      where: { id: "r1", status: "PENDING" },
      data: { status: "CANCELLED", cancelledAt: FIXED_NOW, cancelReason: "Plans changed" },
    });
    expect(prisma.leaveBalance.update).not.toHaveBeenCalled();
    expect(prisma.attendance.deleteMany).not.toHaveBeenCalled();
    expect(result.status).toBe("CANCELLED");
    expect(notify).toHaveBeenCalledWith(prisma, expect.objectContaining({
      type: "LEAVE_CANCELLED", recipientIds: ["m1"],
    }));
    expect(prisma.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ action: "leave.cancel", changes: { previousStatus: "PENDING" } }),
    });
  });

  it("stores a null reason when none is given", async () => {
    await cancel();

    expect(prisma.leaveRequest.updateMany.mock.calls[0][0].data.cancelReason).toBeNull();
  });

  it("cancels future approved leave, restores the balance and removes empty ON_LEAVE rows", async () => {
    prisma.leaveRequest.findUnique.mockResolvedValue(requestRow({ status: "APPROVED", days: 3 }));

    await cancel();

    expect(prisma.leaveBalance.update).toHaveBeenCalledWith({
      where: { employeeId_leaveTypeId_year: { employeeId: "e1", leaveTypeId: "lt1", year: 2026 } },
      data: { used: { decrement: 3 } },
    });
    expect(prisma.attendance.deleteMany).toHaveBeenCalledWith({
      where: {
        employeeId: "e1",
        status: "ON_LEAVE",
        date: { gte: d("2026-06-15"), lte: d("2026-06-17") },
        sessions: { none: {} },
      },
    });
  });

  it("refuses to cancel approved leave that has already started", async () => {
    prisma.leaveRequest.findUnique.mockResolvedValue(
      requestRow({ status: "APPROVED", fromDate: d("2026-06-10"), toDate: d("2026-06-12") }),
    );

    expect(await code(cancel())).toBe("BAD_USER_INPUT");
    expect(prisma.leaveRequest.updateMany).not.toHaveBeenCalled();
  });

  it("allows cancelling approved leave starting tomorrow", async () => {
    prisma.leaveRequest.findUnique.mockResolvedValue(
      requestRow({ status: "APPROVED", fromDate: d("2026-06-11"), toDate: d("2026-06-11") }),
    );

    await expect(cancel()).resolves.toMatchObject({ status: "CANCELLED" });
  });

  it.each(["REJECTED", "CANCELLED"])("refuses to cancel a %s request", async (status) => {
    prisma.leaveRequest.findUnique.mockResolvedValue(requestRow({ status }));

    expect(await code(cancel())).toBe("BAD_USER_INPUT");
  });

  it("aborts without side effects when a concurrent change already flipped the status", async () => {
    prisma.leaveRequest.findUnique.mockResolvedValue(requestRow({ status: "APPROVED" }));
    prisma.leaveRequest.updateMany.mockResolvedValue({ count: 0 });

    expect(await code(cancel())).toBe("BAD_USER_INPUT");
    expect(prisma.leaveBalance.update).not.toHaveBeenCalled();
    expect(prisma.auditLog.create).not.toHaveBeenCalled();
  });
});

describe("reviewLeave", () => {
  const pending = (over: Record<string, unknown> = {}) =>
    requestRow({ employee: { ...requestRow().employee, managerId: "m1" }, reviewedBy: null, ...over });
  const review = (role: string, args: Record<string, unknown> = {}, viewer: string | null = "m1") =>
    mutate("reviewLeave", role, { id: "r1", decision: "APPROVE", ...args }, viewer);

  beforeEach(() => {
    prisma.leaveRequest.findUnique.mockResolvedValue(pending());
    prisma.leaveRequest.updateMany.mockResolvedValue({ count: 1 });
    prisma.leaveRequest.findUniqueOrThrow.mockResolvedValue(requestRow({ status: "APPROVED" }));
    prisma.leaveBalance.update.mockResolvedValue({});
    prisma.attendance.upsert.mockResolvedValue({});
  });

  describe("access and input", () => {
    it("requires authentication and a profile", async () => {
      expect(await code(mutate("reviewLeave", null, { id: "r1", decision: "APPROVE" }))).toBe("UNAUTHENTICATED");
      expect(await code(review("MANAGER", {}, null))).toBe("FORBIDDEN");
    });

    it("requires a decision", async () => {
      expect(await code(mutate("reviewLeave", "HR", { id: "r1" }))).toBe("BAD_USER_INPUT");
    });

    it("rejects conflicting decision and approve flags", async () => {
      expect(await code(review("HR", { decision: "APPROVE", approve: false }))).toBe("BAD_USER_INPUT");
    });

    it("rejects an unknown decision and an over-long note", async () => {
      expect(await code(review("HR", { decision: "MAYBE" }))).toBe("BAD_USER_INPUT");
      expect(await code(review("HR", { note: "x".repeat(501) }))).toBe("BAD_USER_INPUT");
    });

    it("accepts the legacy approve flag, and consistent duplicates", async () => {
      await review("MANAGER", { decision: undefined, approve: true });
      await review("MANAGER", { decision: "APPROVE", approve: true });

      expect(prisma.leaveRequest.updateMany.mock.calls[0][0].data.status).toBe("APPROVED");
      expect(prisma.leaveRequest.updateMany.mock.calls[1][0].data.status).toBe("APPROVED");
    });

    it("treats approve=false as a rejection", async () => {
      await review("MANAGER", { decision: undefined, approve: false });

      expect(prisma.leaveRequest.updateMany.mock.calls[0][0].data.status).toBe("REJECTED");
    });

    it("reports NOT_FOUND for an unknown request", async () => {
      prisma.leaveRequest.findUnique.mockResolvedValue(null);

      expect(await code(review("HR"))).toBe("NOT_FOUND");
    });
  });

  describe("who may review", () => {
    it("forbids reviewing your own request, even for admins", async () => {
      prisma.leaveRequest.findUnique.mockResolvedValue(pending({ employeeId: "h1" }));

      expect(await code(review("ADMIN", {}, "h1"))).toBe("FORBIDDEN");
      expect(prisma.leaveRequest.updateMany).not.toHaveBeenCalled();
    });

    it("forbids a manager from reviewing someone else's report", async () => {
      expect(await code(review("MANAGER", {}, "m2"))).toBe("FORBIDDEN");
    });

    it("forbids regular employees from reviewing even when they are the manager id match", async () => {
      expect(await code(review("EMPLOYEE", {}, "m2"))).toBe("FORBIDDEN");
    });

    it("lets a manager review a direct report", async () => {
      await expect(review("MANAGER")).resolves.toMatchObject({ id: "r1" });
    });

    it.each(["SUPER_ADMIN", "ADMIN", "HR"])("lets %s review anyone's request", async (role) => {
      await expect(review(role, {}, "h1")).resolves.toMatchObject({ id: "r1" });
    });
  });

  describe("status transitions", () => {
    it.each(["APPROVED", "CANCELLED"])("rejects reviewing a %s request", async (status) => {
      prisma.leaveRequest.findUnique.mockResolvedValue(pending({ status }));

      expect(await code(review("HR", {}, "h1"))).toBe("BAD_USER_INPUT");
    });

    it("rejects reviewing a rejected request unless a manager rejected it and HR overrides", async () => {
      prisma.leaveRequest.findUnique.mockResolvedValue(
        pending({ status: "REJECTED", reviewedBy: { user: { role: "HR" } } }),
      );
      expect(await code(review("HR", {}, "h1"))).toBe("BAD_USER_INPUT");

      prisma.leaveRequest.findUnique.mockResolvedValue(
        pending({ status: "REJECTED", reviewedBy: { user: { role: "MANAGER" } } }),
      );
      expect(await code(review("MANAGER"))).toBe("BAD_USER_INPUT");
    });

    it("lets HR override a manager's rejection and approves it", async () => {
      prisma.leaveRequest.findUnique.mockResolvedValue(
        pending({ status: "REJECTED", reviewedById: "m1", reviewedBy: { user: { role: "MANAGER" } } }),
      );

      await review("HR", {}, "h1");

      expect(prisma.leaveRequest.updateMany).toHaveBeenCalledWith({
        where: { id: "r1", status: "REJECTED", reviewedById: "m1" },
        data: expect.objectContaining({ status: "APPROVED", reviewedById: "h1" }),
      });
      expect(prisma.leaveBalance.update).toHaveBeenCalled();
    });

    it("aborts when a concurrent review already changed the request", async () => {
      prisma.leaveRequest.updateMany.mockResolvedValue({ count: 0 });

      expect(await code(review("MANAGER"))).toBe("BAD_USER_INPUT");
      expect(prisma.leaveBalance.update).not.toHaveBeenCalled();
      expect(prisma.attendance.upsert).not.toHaveBeenCalled();
      expect(prisma.auditLog.create).not.toHaveBeenCalled();
    });
  });

  describe("approving", () => {
    it("marks the request approved, stamps the reviewer and note, and audits it", async () => {
      await review("MANAGER", { note: " Enjoy " });
      expect(notify).not.toHaveBeenCalled();
      expect(publishNotificationRefresh).toHaveBeenCalledWith(prisma, ["e1"]);

      expect(prisma.leaveRequest.updateMany).toHaveBeenCalledWith({
        where: { id: "r1", status: "PENDING", reviewedById: null },
        data: { status: "APPROVED", reviewedById: "m1", reviewNote: "Enjoy", reviewedAt: FIXED_NOW },
      });
      expect(prisma.auditLog.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          action: "leave.approve",
          entityId: "r1",
          changes: { previousStatus: "PENDING", note: "Enjoy" },
        }),
      });
    });

    it("adds the days to the used balance of the leave's year", async () => {
      await review("MANAGER");

      expect(prisma.leaveBalance.update).toHaveBeenCalledWith({
        where: { employeeId_leaveTypeId_year: { employeeId: "e1", leaveTypeId: "lt1", year: 2026 } },
        data: { used: { increment: 3 } },
      });
    });

    it("creates ON_LEAVE attendance only for weekdays and never overwrites existing rows", async () => {
      prisma.leaveRequest.findUnique.mockResolvedValue(
        pending({ fromDate: d("2026-06-18"), toDate: d("2026-06-23"), days: 4 }), // Thu..Tue
      );

      await review("MANAGER");

      const dates = prisma.attendance.upsert.mock.calls.map((c) => c[0].where.employeeId_date.date);
      expect(dates).toEqual([d("2026-06-18"), d("2026-06-19"), d("2026-06-22"), d("2026-06-23")]);
      expect(prisma.attendance.upsert).toHaveBeenCalledWith({
        where: { employeeId_date: { employeeId: "e1", date: d("2026-06-18") } },
        create: { employeeId: "e1", date: d("2026-06-18"), status: "ON_LEAVE" },
        update: {},
      });
    });

    it("leaves attendance alone for half-day leave but still consumes balance", async () => {
      prisma.leaveRequest.findUnique.mockResolvedValue(
        pending({ halfDay: "FIRST_HALF", toDate: d("2026-06-15"), days: 0.5 }),
      );

      await review("MANAGER");

      expect(prisma.attendance.upsert).not.toHaveBeenCalled();
      expect(prisma.leaveBalance.update.mock.calls[0][0].data).toEqual({ used: { increment: 0.5 } });
    });
  });

  describe("rejecting", () => {
    it("marks the request rejected without touching balance or attendance", async () => {
      prisma.leaveRequest.findUniqueOrThrow.mockResolvedValue(requestRow({ status: "REJECTED" }));

      const result = await review("MANAGER", { decision: "REJECT", note: "Busy sprint" });

      expect(prisma.leaveRequest.updateMany.mock.calls[0][0].data).toMatchObject({
        status: "REJECTED",
        reviewNote: "Busy sprint",
      });
      expect(prisma.leaveBalance.update).not.toHaveBeenCalled();
      expect(prisma.attendance.upsert).not.toHaveBeenCalled();
      expect(prisma.auditLog.create).toHaveBeenCalledWith({
        data: expect.objectContaining({ action: "leave.reject" }),
      });
      expect(result.status).toBe("REJECTED");
      expect(notify).toHaveBeenCalledWith(prisma, expect.objectContaining({
        type: "LEAVE_REJECTED", recipientIds: ["e1"], body: expect.stringContaining("Busy sprint"),
      }));
    });

    it("stores a null note when none is given", async () => {
      await review("MANAGER", { decision: "REJECT" });

      expect(prisma.leaveRequest.updateMany.mock.calls[0][0].data.reviewNote).toBeNull();
    });
  });
});

describe("adjustLeaveBalance", () => {
  const input = { employeeId: "e1", leaveTypeId: "lt1", year: 2026, days: 2, reason: "Bonus day" };
  const adjust = (over: Record<string, unknown> = {}, role = "HR") =>
    mutate("adjustLeaveBalance", role, { input: { ...input, ...over } });

  beforeEach(() => {
    prisma.leaveBalance.update
      .mockResolvedValueOnce({ allocated: 10 })
      .mockResolvedValueOnce(balanceRow({ allocated: 12, used: 1 }));
  });

  it("requires authentication and HR-level role", async () => {
    expect(await code(mutate("adjustLeaveBalance", null, { input }))).toBe("UNAUTHENTICATED");
    expect(await code(adjust({}, "MANAGER"))).toBe("FORBIDDEN");
    expect(await code(adjust({}, "EMPLOYEE"))).toBe("FORBIDDEN");
  });

  it.each([
    ["zero days", { days: 0 }],
    ["a quarter day", { days: 0.25 }],
    ["more than 365 days", { days: 366 }],
    ["less than -365 days", { days: -366 }],
    ["a short reason", { reason: "x" }],
    ["a year out of range", { year: 1990 }],
    ["a blank employee id", { employeeId: "" }],
  ])("rejects %s", async (_label, over) => {
    expect(await code(adjust(over))).toBe("BAD_USER_INPUT");
    expect(prisma.leaveBalance.update).not.toHaveBeenCalled();
  });

  it("reports NOT_FOUND when the employee has no such balance", async () => {
    prisma.leaveBalance.update.mockReset().mockRejectedValue({ code: "P2025" });

    expect(await code(adjust())).toBe("NOT_FOUND");
  });

  it("rejects an adjustment that would make the allocation negative", async () => {
    expect(await code(adjust({ days: -10.5 }))).toBe("BAD_USER_INPUT");
    expect(prisma.leaveBalance.update).toHaveBeenCalledTimes(1);
  });

  it("allows reducing the allocation to exactly zero", async () => {
    await expect(adjust({ days: -10 })).resolves.toBeDefined();
  });

  it("locks the row, increments the allocation and audits the adjustment", async () => {
    await adjust({ days: 1.5, reason: "  Bonus day " });

    const key = { employeeId_leaveTypeId_year: { employeeId: "e1", leaveTypeId: "lt1", year: 2026 } };
    expect(prisma.leaveBalance.update).toHaveBeenNthCalledWith(1, { where: key, data: { allocated: { increment: 0 } } });
    expect(prisma.leaveBalance.update).toHaveBeenNthCalledWith(2, {
      where: key,
      data: { allocated: { increment: 1.5 } },
      include: { leaveType: true },
    });
    expect(prisma.auditLog.create).toHaveBeenCalledWith({
      data: {
        actorId: "u1",
        action: "leave_balance.adjust",
        entity: "LeaveBalance",
        entityId: "b1",
        changes: { employeeId: "e1", leaveTypeId: "lt1", year: 2026, days: 1.5, reason: "Bonus day" },
      },
    });
  });

  it("returns the refreshed balance including pending days", async () => {
    prisma.leaveRequest.aggregate.mockResolvedValue({ _sum: { days: 2 } });

    const result = await adjust();

    expect(result).toMatchObject({
      id: "b1",
      year: 2026,
      annualQuota: 12,
      allocated: 12,
      used: 1,
      pending: 2,
      available: 9,
    });
  });
});
