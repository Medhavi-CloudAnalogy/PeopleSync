import type { GraphQLError } from "graphql";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { GraphQLContext } from "../../../../src/graphql/context";
import { timesheetResolvers } from "../../../../src/graphql/resolvers/timesheet/timesheet.resolver";

const WEEK = "2026-03-02"; // a Monday
const day = (d: string) => new Date(`${d}T00:00:00.000Z`);

const prisma = {
  company: { findFirst: vi.fn() },
  employee: { count: vi.fn(), findUnique: vi.fn(), findUniqueOrThrow: vi.fn(), findMany: vi.fn() },
  projectMember: { findMany: vi.fn(), findFirst: vi.fn() },
  timesheetEntry: { findMany: vi.fn() },
  leaveRequest: { findMany: vi.fn() },
  shift: { findMany: vi.fn(), findFirst: vi.fn(), findUnique: vi.fn() },
};

const ctxFor = (role: string | null, employeeId: string | null = "viewer") =>
  ({
    prisma,
    user: role ? { id: "u1", role } : null,
    getViewerEmployeeId: async () => employeeId,
  }) as unknown as GraphQLContext;

type Resolver = (...a: unknown[]) => Promise<unknown>;
const query = (name: string, args: unknown, ctx: GraphQLContext) =>
  (timesheetResolvers.Query[name as keyof typeof timesheetResolvers.Query] as unknown as Resolver)(null, args, ctx);

const failure = async (p: Promise<unknown>) => {
  try {
    await p;
  } catch (e) {
    return e as GraphQLError;
  }
  throw new Error("expected the call to fail");
};

const task = (over: Record<string, unknown> = {}) => ({
  id: "t1", code: "APO-1", name: "Dev", kind: "BILLABLE",
  project: { id: "p1", code: "APO", name: "Apollo", clientName: null },
  ...over,
});
const entry = (over: Record<string, unknown> = {}) => ({
  id: "en1", taskId: "t1", employeeId: "emp", date: day("2026-03-03"), minutes: 120, status: "SUBMITTED",
  comment: null, reviewNote: null, reviewedAt: null, reviewedBy: null, task: task(),
  employee: { id: "emp", employeeCode: "E-1", firstName: "Asha", lastName: "Rao" },
  ...over,
});
const person = (id: string, firstName: string, over: Record<string, unknown> = {}) => ({
  id, employeeCode: `E-${id}`, firstName, lastName: "Rao", shiftId: null, managerId: "viewer", ...over,
});

beforeEach(() => {
  for (const group of Object.values(prisma)) for (const fn of Object.values(group)) (fn as ReturnType<typeof vi.fn>).mockReset();
  prisma.company.findFirst.mockResolvedValue({ timezone: "UTC" });
  prisma.employee.findUniqueOrThrow.mockResolvedValue({ shiftId: null });
  prisma.employee.findMany.mockResolvedValue([]);
  prisma.projectMember.findMany.mockResolvedValue([]);
  prisma.timesheetEntry.findMany.mockResolvedValue([]);
  prisma.leaveRequest.findMany.mockResolvedValue([]);
  prisma.shift.findMany.mockResolvedValue([{ id: "s1", fullDayMinutes: 480, isDefault: true }]);
  prisma.shift.findFirst.mockResolvedValue({ fullDayMinutes: 480 });
  prisma.shift.findUnique.mockResolvedValue(null);
});

describe("myTimesheet", () => {
  it("requires authentication and an employee profile", async () => {
    expect((await failure(query("myTimesheet", { weekStart: WEEK }, ctxFor(null)))).extensions.code).toBe("UNAUTHENTICATED");
    expect((await failure(query("myTimesheet", { weekStart: WEEK }, ctxFor("EMPLOYEE", null)))).extensions.code).toBe("FORBIDDEN");
  });

  it("rejects a malformed week", async () => {
    expect((await failure(query("myTimesheet", { weekStart: "03/02/2026" }, ctxFor("EMPLOYEE")))).extensions.code).toBe("BAD_USER_INPUT");
  });

  it("returns an empty week with seven days and expected hours", async () => {
    const sheet = (await query("myTimesheet", { weekStart: WEEK }, ctxFor("EMPLOYEE"))) as Record<string, any>;
    expect(sheet).toMatchObject({ weekStart: WEEK, weekEnd: "2026-03-08", status: "EMPTY", rows: [] });
    expect(sheet.days).toHaveLength(7);
    expect(sheet.totals.loggedMinutes).toBe(0);
    expect(sheet.totals.expectedMinutes).toBe(sheet.days.filter((d: { isWeeklyOff: boolean }) => !d.isWeeklyOff).length * 480);
  });

  it("groups entries by task and splits billable from non-billable totals", async () => {
    prisma.timesheetEntry.findMany.mockResolvedValue([
      entry({ id: "a", minutes: 120, status: "DRAFT" }),
      entry({ id: "b", date: day("2026-03-04"), minutes: 60, status: "DRAFT" }),
      entry({ id: "c", taskId: "t2", minutes: 30, status: "DRAFT", task: task({ id: "t2", code: "APO-2", kind: "LEARNING" }) }),
    ]);
    const sheet = (await query("myTimesheet", { weekStart: WEEK }, ctxFor("EMPLOYEE"))) as Record<string, any>;

    expect(sheet.status).toBe("DRAFT");
    expect(sheet.rows).toHaveLength(2);
    expect(sheet.rows[0].entries).toHaveLength(2);
    expect(sheet.rows.every((r: { canReview: boolean }) => r.canReview === false)).toBe(true);
    expect(sheet.totals).toMatchObject({ billableMinutes: 180, nonBillableMinutes: 30, loggedMinutes: 210 });
    expect(sheet.days[1].minutes).toBe(150);
  });

  it("counts approved leave as time off in the logged total", async () => {
    prisma.leaveRequest.findMany.mockResolvedValue([{ fromDate: day("2026-03-03"), toDate: day("2026-03-03"), halfDay: false }]);
    const sheet = (await query("myTimesheet", { weekStart: WEEK }, ctxFor("EMPLOYEE"))) as Record<string, any>;
    expect(sheet.totals.timeOffMinutes).toBe(480);
    expect(sheet.totals.loggedMinutes).toBe(480);
  });

  it.each([
    [["SUBMITTED", "DRAFT"], "SUBMITTED"],
    [["APPROVED", "APPROVED"], "APPROVED"],
    [["APPROVED", "SUBMITTED"], "PARTIALLY_APPROVED"],
    [["APPROVED", "REJECTED"], "REJECTED"],
  ])("derives the week status from %j", async (statuses, expected) => {
    prisma.timesheetEntry.findMany.mockResolvedValue(
      (statuses as string[]).map((status, i) => entry({ id: `e${i}`, date: day(`2026-03-0${3 + i}`), status })),
    );
    const sheet = (await query("myTimesheet", { weekStart: WEEK }, ctxFor("EMPLOYEE"))) as { status: string };
    expect(sheet.status).toBe(expected);
  });
});

describe("employeeTimesheet", () => {
  const view = (role: string, employeeId = "emp") => query("employeeTimesheet", { employeeId, weekStart: WEEK }, ctxFor(role));

  it("is forbidden when the viewer has no relationship to the employee", async () => {
    prisma.employee.findUnique.mockResolvedValue({ managerId: "someone-else" });
    prisma.projectMember.findFirst.mockResolvedValue(null);
    const err = await failure(view("EMPLOYEE"));
    expect(err.extensions.code).toBe("FORBIDDEN");
  });

  it("is forbidden for an unknown employee", async () => {
    prisma.employee.findUnique.mockResolvedValue(null);
    expect((await failure(view("MANAGER"))).extensions.code).toBe("FORBIDDEN");
  });

  it("hides drafts from the reporting manager and marks reviewable rows", async () => {
    prisma.employee.findUnique.mockResolvedValue({ managerId: "viewer" });
    prisma.timesheetEntry.findMany
      .mockResolvedValueOnce([entry()]) // the week's entries
      .mockResolvedValueOnce([{ taskId: "t1" }]); // tasks the viewer may review
    const sheet = (await view("MANAGER")) as Record<string, any>;

    expect(JSON.stringify(prisma.timesheetEntry.findMany.mock.calls[0][0].where)).toContain('"not":"DRAFT"');
    expect(sheet.rows[0].canReview).toBe(true);
  });

  it("lets HR see everything but never review", async () => {
    prisma.employee.count.mockResolvedValue(1);
    prisma.timesheetEntry.findMany.mockResolvedValueOnce([entry()]).mockResolvedValueOnce([]);
    const sheet = (await view("HR")) as Record<string, any>;
    expect(sheet.rows[0].canReview).toBe(false);
  });

  it("limits a project manager to non-learning entries on their projects", async () => {
    prisma.employee.findUnique.mockResolvedValue({ managerId: "other" });
    prisma.projectMember.findFirst.mockResolvedValue({ id: "pm1" });
    prisma.timesheetEntry.findMany.mockResolvedValueOnce([entry()]).mockResolvedValueOnce([{ taskId: "t1" }]);
    await view("EMPLOYEE");

    const filter = JSON.stringify(prisma.timesheetEntry.findMany.mock.calls[0][0].where);
    expect(filter).toContain('"kind":{"not":"LEARNING"}');
    expect(filter).toContain('"role":"MANAGER"');
  });

  it("lets a person open their own timesheet including drafts", async () => {
    prisma.employee.count.mockResolvedValue(1);
    prisma.timesheetEntry.findMany.mockResolvedValueOnce([entry({ status: "DRAFT", employeeId: "viewer" })]).mockResolvedValueOnce([]);
    const sheet = (await view("EMPLOYEE", "viewer")) as { status: string };
    expect(sheet.status).toBe("DRAFT");
  });
});

describe("teamTimesheets", () => {
  const team = (args: Record<string, unknown> = {}, role = "MANAGER") =>
    query("teamTimesheets", { weekStart: WEEK, ...args }, ctxFor(role)) as Promise<{ items: any[]; total: number; page: number; pageSize: number }>;

  it("returns nothing when there is nobody in scope", async () => {
    expect(await team()).toEqual({ items: [], total: 0, page: 1, pageSize: 20 });
    expect(prisma.timesheetEntry.findMany).not.toHaveBeenCalled();
  });

  it("scopes a manager to reports and managed projects, and excludes themselves", async () => {
    prisma.projectMember.findMany.mockResolvedValue([{ projectId: "p1" }]);
    await team();
    const where = JSON.stringify(prisma.employee.findMany.mock.calls[0][0].where);
    expect(where).toContain('"managerId":"viewer"');
    expect(where).toContain('"projectId":{"in":["p1"]}');
    expect(where).toContain('"id":{"not":"viewer"}');
  });

  it("does not scope HR and sends the search to the server", async () => {
    await team({ search: "asha" }, "HR");
    const where = JSON.stringify(prisma.employee.findMany.mock.calls[0][0].where);
    expect(where).not.toContain('"managerId"');
    expect(where).toContain('"contains":"asha"');
  });

  it("lists people with pending reviews first and reports logged vs expected", async () => {
    prisma.employee.findMany.mockResolvedValue([person("a", "Asha"), person("b", "Bela"), person("c", "Chitra")]);
    prisma.timesheetEntry.findMany
      .mockResolvedValueOnce([
        { employeeId: "a", minutes: 480, status: "APPROVED", task: { kind: "BILLABLE", projectId: "p1" } },
        { employeeId: "b", minutes: 240, status: "SUBMITTED", task: { kind: "BILLABLE", projectId: "p1" } },
      ])
      .mockResolvedValueOnce([{ employeeId: "b", taskId: "t1" }, { employeeId: "b", taskId: "t2" }]);
    const page = await team();

    expect(page.items.map((i) => i.employee.firstName)).toEqual(["Bela", "Asha", "Chitra"]);
    expect(page.items[0]).toMatchObject({ pendingCount: 2, status: "SUBMITTED", loggedMinutes: 240, expectedMinutes: 2400 });
    expect(page.items[1]).toMatchObject({ pendingCount: 0, status: "APPROVED", loggedMinutes: 480 });
    expect(page.items[2]).toMatchObject({ status: "EMPTY", loggedMinutes: 0 });
  });

  it("hides learning time from a project manager who is not the reporting manager", async () => {
    prisma.projectMember.findMany.mockResolvedValue([{ projectId: "p1" }]);
    prisma.employee.findMany.mockResolvedValue([person("a", "Asha", { managerId: "other" })]);
    prisma.timesheetEntry.findMany
      .mockResolvedValueOnce([
        { employeeId: "a", minutes: 300, status: "SUBMITTED", task: { kind: "BILLABLE", projectId: "p1" } },
        { employeeId: "a", minutes: 60, status: "SUBMITTED", task: { kind: "LEARNING", projectId: "p1" } },
        { employeeId: "a", minutes: 90, status: "SUBMITTED", task: { kind: "BILLABLE", projectId: "p9" } },
      ])
      .mockResolvedValueOnce([]);
    const page = await team();
    expect(page.items[0].loggedMinutes).toBe(300);
  });

  it("paginates on the server", async () => {
    prisma.employee.findMany.mockResolvedValue(["Asha", "Bela", "Chitra"].map((n, i) => person(`p${i}`, n)));
    const page = await team({ page: 2, pageSize: 2 });
    expect(page).toMatchObject({ total: 3, page: 2, pageSize: 2 });
    expect(page.items.map((i) => i.employee.firstName)).toEqual(["Chitra"]);
  });

  it("requires an employee profile", async () => {
    expect((await failure(query("teamTimesheets", { weekStart: WEEK }, ctxFor("MANAGER", null)))).extensions.code).toBe("FORBIDDEN");
  });
});

describe("timesheetQueue", () => {
  it("requires authentication and returns an empty page without a profile", async () => {
    expect((await failure(query("timesheetQueue", {}, ctxFor(null)))).extensions.code).toBe("UNAUTHENTICATED");
    expect(await query("timesheetQueue", {}, ctxFor("MANAGER", null))).toMatchObject({ items: [], total: 0 });
  });

  it("only asks for submitted entries the viewer may review", async () => {
    await query("timesheetQueue", {}, ctxFor("MANAGER"));
    const where = JSON.stringify(prisma.timesheetEntry.findMany.mock.calls[0][0].where);
    expect(where).toContain('"status":"SUBMITTED"');
    expect(where).toContain('"employeeId":{"not":"viewer"}');
    expect(where).toContain('"kind":{"not":"LEARNING"}');
  });

  it("groups by employee, week and task with totals, oldest week first", async () => {
    prisma.timesheetEntry.findMany.mockResolvedValue([
      entry({ id: "old", date: day("2026-02-24"), minutes: 60 }),
      entry({ id: "n1", date: day("2026-03-03"), minutes: 120 }),
      entry({ id: "n2", date: day("2026-03-04"), minutes: 30 }),
    ]);
    const page = (await query("timesheetQueue", {}, ctxFor("MANAGER"))) as { items: any[]; total: number };

    expect(page.total).toBe(2);
    expect(page.items.map((i) => i.weekStart)).toEqual(["2026-02-23", "2026-03-02"]);
    expect(page.items[1]).toMatchObject({ totalMinutes: 150 });
    expect(page.items[1].entries).toHaveLength(2);
  });

  it("paginates the queue", async () => {
    prisma.timesheetEntry.findMany.mockResolvedValue([
      entry({ id: "a", date: day("2026-02-24") }),
      entry({ id: "b", date: day("2026-03-03") }),
    ]);
    const page = (await query("timesheetQueue", { page: 2, pageSize: 1 }, ctxFor("MANAGER"))) as { items: any[]; total: number };
    expect(page.total).toBe(2);
    expect(page.items).toHaveLength(1);
    expect(page.items[0].weekStart).toBe("2026-03-02");
  });
});
