import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { dashboardResolvers } from "../../../../src/graphql/resolvers/system/dashboard.resolver";
import { codeOf, createPrismaMock, ctxFor, run } from "../../../helpers/attorg-mocks";

const { prisma, reset } = createPrismaMock();
const stats = (role: string | null = "EMPLOYEE", opts = {}) =>
  run(dashboardResolvers.Query.dashboardStats, {}, ctxFor(prisma, role, opts));

const d = (iso: string) => new Date(`${iso}T00:00:00.000Z`);
const person = (over: Record<string, unknown> = {}) => ({
  id: "e1",
  firstName: "Asha",
  lastName: "Rao",
  dateOfBirth: null,
  joinedAt: d("2026-10-01"),
  ...over,
});

// 2026-10-28 10:00Z is 15:30 IST, so the company day is 2026-10-28
const NOW = new Date("2026-10-28T10:00:00Z");

beforeEach(() => {
  reset();
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
  prisma.company.findFirst.mockResolvedValue({ timezone: "Asia/Kolkata" });
  prisma.employee.count.mockResolvedValue(0);
  prisma.employee.findMany.mockResolvedValue([]);
  prisma.attendance.count.mockResolvedValue(0);
  prisma.leaveRequest.count.mockResolvedValue(0);
  prisma.regularizationRequest.count.mockResolvedValue(0);
});

afterEach(() => {
  vi.useRealTimers();
});

// First findMany call is joiners, second is people.
const stubPeople = (people: unknown[], joiners: unknown[] = []) => {
  prisma.employee.findMany.mockImplementation(async (args: any) => (args.take === 20 ? joiners : people));
};

describe("dashboardStats access", () => {
  it("requires authentication", async () => {
    expect(await codeOf(stats(null))).toBe("UNAUTHENTICATED");
  });

  it.each(["EMPLOYEE", "MANAGER", "HR", "ADMIN", "SUPER_ADMIN"])("is available to %s", async (role) => {
    await expect(stats(role)).resolves.toMatchObject({ totalEmployees: 0 });
  });
});

describe("dashboardStats headcounts", () => {
  it("returns the company's calendar date for milestone grouping", async () => {
    expect(await stats()).toMatchObject({ today: "2026-10-28" });
  });

  it("counts employees by status and excludes exited from the total", async () => {
    prisma.employee.count.mockImplementation(async ({ where }: any) => ({ ACTIVE: 10, ON_NOTICE: 2, EXITED: 5 })[where.status as string]);
    expect(await stats()).toMatchObject({
      totalEmployees: 12,
      activeEmployees: 10,
      onNoticeEmployees: 2,
      exitedEmployees: 5,
    });
  });

  it("counts today's present and half-day attendance for the company date", async () => {
    prisma.attendance.count.mockResolvedValue(7);
    const result = await stats();
    expect(result.presentToday).toBe(7);
    expect(prisma.attendance.count).toHaveBeenCalledWith({
      where: { date: d("2026-10-28"), status: { in: ["PRESENT", "HALF_DAY"] } },
    });
  });

  it("counts approved leave overlapping today", async () => {
    prisma.leaveRequest.count.mockImplementation(async ({ where }: any) => (where.status === "APPROVED" ? 3 : 0));
    const result = await stats();
    expect(result.onLeaveToday).toBe(3);
    expect(prisma.leaveRequest.count).toHaveBeenCalledWith({
      where: { status: "APPROVED", fromDate: { lte: d("2026-10-28") }, toDate: { gte: d("2026-10-28") } },
    });
  });

  it("uses the company timezone to decide today", async () => {
    vi.setSystemTime(new Date("2026-10-28T20:00:00Z")); // 01:30 on the 29th in IST
    await stats();
    expect(prisma.attendance.count.mock.calls[0][0].where.date).toEqual(d("2026-10-29"));
    prisma.company.findFirst.mockResolvedValue({ timezone: "America/New_York" });
    prisma.attendance.count.mockClear();
    await stats();
    expect(prisma.attendance.count.mock.calls[0][0].where.date).toEqual(d("2026-10-28"));
  });

  it("falls back to Asia/Kolkata when no company exists", async () => {
    prisma.company.findFirst.mockResolvedValue(null);
    vi.setSystemTime(new Date("2026-10-28T20:00:00Z"));
    await stats();
    expect(prisma.attendance.count.mock.calls[0][0].where.date).toEqual(d("2026-10-29"));
  });
});

describe("dashboardStats new joiners", () => {
  it("queries non-exited joiners of the last 30 days, newest first, capped at 20", async () => {
    await stats();
    const joinerCall = prisma.employee.findMany.mock.calls.map((c) => c[0]).find((a) => a.take === 20);
    expect(joinerCall.where).toEqual({ status: { not: "EXITED" }, joinedAt: { gte: d("2026-09-28") } });
    expect(joinerCall.orderBy).toEqual({ joinedAt: "desc" });
  });

  it("maps joiners to the GraphQL shape", async () => {
    stubPeople([], [
      { id: "e2", employeeCode: "EMP002", firstName: "Ravi", lastName: "K", joinedAt: new Date("2026-10-20T00:00:00Z"), department: { name: "Sales" } },
    ]);
    expect((await stats()).newJoiners).toEqual([
      { id: "e2", employeeCode: "EMP002", name: "Ravi K", department: "Sales", joinedAt: "2026-10-20" },
    ]);
  });
});

describe("dashboardStats upcoming birthdays", () => {
  const birthdays = async (people: unknown[]) => {
    stubPeople(people);
    return (await stats()).upcomingBirthdays;
  };

  it("includes birthdays today and exactly 30 days ahead, excludes later ones", async () => {
    const result = await birthdays([
      person({ id: "today", dateOfBirth: d("1990-10-28") }),
      person({ id: "edge", dateOfBirth: d("1990-11-27") }),
      person({ id: "late", dateOfBirth: d("1990-11-28") }),
    ]);
    expect(result.map((b: any) => b.id)).toEqual(["today", "edge"]);
  });

  it("sorts by next occurrence and wraps across the year end", async () => {
    vi.setSystemTime(new Date("2026-12-20T10:00:00Z"));
    const result = await birthdays([
      person({ id: "feb", dateOfBirth: d("1990-02-01") }),
      person({ id: "jan", dateOfBirth: d("1990-01-10") }),
      person({ id: "dec", dateOfBirth: d("1990-12-25") }),
    ]);
    expect(result.map((b: any) => b.id)).toEqual(["dec", "jan"]);
  });

  it("reports month and day of the next occurrence and a full name", async () => {
    const [b] = await birthdays([person({ dateOfBirth: d("1990-11-05") })]);
    expect(b).toEqual({ id: "e1", name: "Asha Rao", month: 11, day: 5 });
  });

  it("skips employees without a date of birth", async () => {
    expect(await birthdays([person({ dateOfBirth: null })])).toEqual([]);
  });

  it("moves a Feb 29 birthday to Mar 1 in a non-leap year", async () => {
    vi.setSystemTime(new Date("2027-02-20T10:00:00Z"));
    const [b] = await birthdays([person({ dateOfBirth: d("1992-02-29") })]);
    expect(b).toMatchObject({ month: 3, day: 1 });
  });

  it("caps the list at 20 entries", async () => {
    const many = Array.from({ length: 25 }, (_, i) => person({ id: `p${i}`, dateOfBirth: d("1990-11-01") }));
    expect(await birthdays(many)).toHaveLength(20);
  });
});

describe("dashboardStats upcoming anniversaries", () => {
  const anniversaries = async (people: unknown[]) => {
    stubPeople(people);
    return (await stats()).upcomingAnniversaries;
  };

  it("reports completed years for anniversaries inside the window, sorted by date", async () => {
    const result = await anniversaries([
      person({ id: "later", joinedAt: d("2020-11-20") }),
      person({ id: "sooner", joinedAt: d("2024-10-30") }),
    ]);
    expect(result).toEqual([
      { id: "sooner", name: "Asha Rao", years: 2, month: 10, day: 30 },
      { id: "later", name: "Asha Rao", years: 6, month: 11, day: 20 },
    ]);
  });

  it("includes an anniversary falling today", async () => {
    const [a] = await anniversaries([person({ joinedAt: d("2025-10-28") })]);
    expect(a).toMatchObject({ years: 1, month: 10, day: 28 });
  });

  it("excludes employees with less than a year of service", async () => {
    expect(await anniversaries([person({ joinedAt: d("2026-10-10") })])).toEqual([]);
  });

  it("excludes anniversaries beyond the 30-day window", async () => {
    expect(await anniversaries([person({ joinedAt: d("2020-12-15") })])).toEqual([]);
  });

  it("caps the list at 20 entries", async () => {
    const many = Array.from({ length: 25 }, (_, i) => person({ id: `p${i}`, joinedAt: d("2020-11-01") }));
    expect(await anniversaries(many)).toHaveLength(20);
  });
});

describe("dashboardStats pendingApprovals", () => {
  beforeEach(() => {
    prisma.leaveRequest.count.mockImplementation(async ({ where }: any) => (where.status === "APPROVED" ? 0 : 4));
    prisma.regularizationRequest.count.mockResolvedValue(2);
  });

  it.each(["SUPER_ADMIN", "ADMIN", "HR"])("sums leave and regularization requests for %s", async (role) => {
    expect((await stats(role)).pendingApprovals).toBe(6);
  });

  it("scopes a manager to direct reports", async () => {
    const result = await stats("MANAGER", { viewerEmployeeId: "m1" });
    expect(result.pendingApprovals).toBe(6);
    const where = prisma.regularizationRequest.count.mock.calls[0][0].where;
    expect(where).toMatchObject({ status: "PENDING", employeeId: { not: "m1" }, employee: { managerId: "m1" } });
  });

  it("excludes the viewer's own requests for privileged roles", async () => {
    await stats("HR", { viewerEmployeeId: "hr1" });
    const where = prisma.regularizationRequest.count.mock.calls[0][0].where;
    expect(where.employeeId).toEqual({ not: "hr1" });
    expect(where.employee).toBeUndefined();
  });

  it("is 0 for plain employees without querying approvals", async () => {
    expect((await stats("EMPLOYEE")).pendingApprovals).toBe(0);
    expect(prisma.regularizationRequest.count).not.toHaveBeenCalled();
  });

  it("is 0 when the account has no employee profile", async () => {
    expect((await stats("ADMIN", { viewerEmployeeId: null })).pendingApprovals).toBe(0);
    expect(prisma.regularizationRequest.count).not.toHaveBeenCalled();
  });
});
