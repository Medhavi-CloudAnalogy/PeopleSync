import type { GraphQLError } from "graphql";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { GraphQLContext } from "../../../../src/graphql/context";
import { timesheetResolvers } from "../../../../src/graphql/resolvers/timesheet/timesheet.resolver";
import { managerOf, notify, publishNotificationRefresh } from "../../../../src/utils/notifications";

vi.mock("../../../../src/utils/notifications", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../../../src/utils/notifications")>()),
  notify: vi.fn(async () => 0),
  managerOf: vi.fn(async () => null),
  hrRecipients: vi.fn(async () => []),
  submissionRecipients: vi.fn(async () => []),
  publishNotificationRefresh: vi.fn(async () => undefined),
}));

// 2026-03-04 is a Wednesday; the week starts on Monday 2026-03-02.
const NOW = new Date("2026-03-04T08:00:00.000Z");
const WEEK = "2026-03-02";

const tx = {
  company: { findFirst: vi.fn() },
  projectTask: { findMany: vi.fn() },
  projectMember: { findMany: vi.fn() },
  timesheetEntry: {
    findMany: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    updateMany: vi.fn(),
    delete: vi.fn(),
    groupBy: vi.fn(),
  },
  timesheetEvent: { create: vi.fn(), createMany: vi.fn() },
  auditLog: { create: vi.fn() },
  employee: { findUniqueOrThrow: vi.fn(), findMany: vi.fn(), count: vi.fn() },
  leaveRequest: { findMany: vi.fn() },
  shift: { findUnique: vi.fn(), findFirst: vi.fn() },
};
const prisma = { ...tx, $transaction: vi.fn(async (fn: (t: typeof tx) => unknown) => fn(tx)) };

const ctxFor = (role: string | null, employeeId: string | null = "e1") =>
  ({
    prisma,
    user: role ? { id: "u1", role } : null,
    getViewerEmployeeId: async () => employeeId,
  }) as unknown as GraphQLContext;

type Resolver = (...a: unknown[]) => Promise<unknown>;
const call = (name: string, args: unknown, ctx = ctxFor("EMPLOYEE")) =>
  (timesheetResolvers.Mutation[name as keyof typeof timesheetResolvers.Mutation] as unknown as Resolver)(null, args, ctx);

const failure = async (p: Promise<unknown>) => {
  try {
    await p;
  } catch (e) {
    return e as GraphQLError;
  }
  throw new Error("expected the call to fail");
};

const day = (d: string) => new Date(`${d}T00:00:00.000Z`);
const entry = (over: Record<string, unknown> = {}) => ({
  id: "en1",
  taskId: "t1",
  date: day("2026-03-03"),
  minutes: 60,
  status: "DRAFT",
  comment: null,
  reviewNote: null,
  reviewedAt: null,
  reviewedBy: null,
  task: {
    id: "t1",
    code: "T-1",
    name: "Task",
    kind: "BILLABLE",
    project: { id: "p1", code: "P", name: "Project", clientName: null },
  },
  ...over,
});
const task = (over: Record<string, unknown> = {}) => ({ id: "t1", project: { startsOn: null, endsOn: null }, ...over });
const input = (over: Record<string, unknown> = {}) => ({
  taskId: "t1",
  date: "2026-03-03",
  minutes: 60,
  comment: "worked on it",
  ...over,
});

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
  for (const group of Object.values(tx)) for (const fn of Object.values(group)) (fn as ReturnType<typeof vi.fn>).mockReset();
  prisma.$transaction.mockClear();
  tx.company.findFirst.mockResolvedValue({ timezone: "UTC" });
  tx.projectTask.findMany.mockResolvedValue([task()]);
  tx.projectMember.findMany.mockResolvedValue([]);
  tx.timesheetEntry.findMany.mockResolvedValue([]);
  tx.timesheetEntry.groupBy.mockResolvedValue([]);
  tx.timesheetEntry.updateMany.mockResolvedValue({ count: 1 });
  tx.employee.findUniqueOrThrow.mockResolvedValue({ shiftId: null });
  tx.employee.findMany.mockResolvedValue([]);
  tx.leaveRequest.findMany.mockResolvedValue([]);
  tx.shift.findUnique.mockResolvedValue(null);
  tx.shift.findFirst.mockResolvedValue({ fullDayMinutes: 480 });
});

afterEach(() => vi.useRealTimers());

describe("saveTimesheetEntries", () => {
  const save = (entries: unknown[], ctx?: GraphQLContext) => call("saveTimesheetEntries", { weekStart: WEEK, entries }, ctx);

  it("requires authentication", async () => {
    expect((await failure(save([input()], ctxFor(null)))).extensions.code).toBe("UNAUTHENTICATED");
  });

  it("requires a linked employee profile", async () => {
    expect((await failure(save([input()], ctxFor("EMPLOYEE", null)))).extensions.code).toBe("FORBIDDEN");
  });

  it("rejects a weekStart that is not a Monday", async () => {
    const error = await failure(call("saveTimesheetEntries", { weekStart: "2026-03-03", entries: [input()] }));
    expect(error.message).toMatch(/Monday/);
  });

  it("requires a comment for every entry with time", async () => {
    const error = await failure(save([input({ comment: "   " })]));
    expect(error.extensions.code).toBe("BAD_USER_INPUT");
    expect(tx.timesheetEntry.create).not.toHaveBeenCalled();
  });

  it("does not need a comment to clear a cell", async () => {
    tx.timesheetEntry.findMany.mockResolvedValue([entry()]);
    await save([input({ minutes: 0, comment: null })]);
    expect(tx.timesheetEntry.delete).toHaveBeenCalledWith({ where: { id: "en1" } });
  });

  it.each([
    ["negative minutes", { minutes: -1 }],
    ["more than 24 hours", { minutes: 1441 }],
    ["fractional minutes", { minutes: 30.5 }],
    ["a malformed date", { date: "03/03/2026" }],
  ])("rejects %s", async (_label, over) => {
    expect((await failure(save([input(over)]))).extensions.code).toBe("BAD_USER_INPUT");
  });

  it("rejects an empty entry list", async () => {
    expect((await failure(save([]))).extensions.code).toBe("BAD_USER_INPUT");
  });

  it("rejects dates outside the selected week", async () => {
    const error = await failure(save([input({ date: "2026-03-09" })]));
    expect(error.message).toMatch(/outside the selected week/);
  });

  it("rejects two entries for the same task and day", async () => {
    const error = await failure(save([input(), input({ minutes: 30 })]));
    expect(error.message).toMatch(/Duplicate/);
  });

  it("rejects tasks the employee is not allocated to", async () => {
    tx.projectTask.findMany.mockResolvedValue([]);
    const error = await failure(save([input()]));
    expect(error.message).toMatch(/not allocated/);
    expect(tx.timesheetEntry.create).not.toHaveBeenCalled();
  });

  it("rejects dates outside the project's dates", async () => {
    tx.projectTask.findMany.mockResolvedValue([task({ project: { startsOn: day("2026-03-04"), endsOn: null } })]);
    const error = await failure(save([input({ date: "2026-03-03" })]));
    expect(error.message).toMatch(/outside the project's dates/);
  });

  it.each(["SUBMITTED", "APPROVED"])("does not edit an entry that is already %s", async (status) => {
    tx.timesheetEntry.findMany.mockResolvedValue([entry({ status })]);
    const error = await failure(save([input()]));
    expect(error.message).toMatch(/can't be edited/);
    expect(tx.timesheetEntry.update).not.toHaveBeenCalled();
  });

  it("rejects a day that adds up to more than 24 hours across tasks", async () => {
    tx.timesheetEntry.groupBy.mockResolvedValue([{ date: day("2026-03-03"), _sum: { minutes: 1500 } }]);
    const error = await failure(save([input()]));
    expect(error.message).toMatch(/exceeds 24 hours/);
  });

  it("creates new entries as drafts", async () => {
    await save([input()]);
    expect(tx.timesheetEntry.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        employeeId: "e1",
        taskId: "t1",
        minutes: 60,
        comment: "worked on it",
        status: "DRAFT",
        date: day("2026-03-03"),
      }),
    });
    expect(tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ actorId: "u1", action: "timesheet.save", entity: "Timesheet" }),
    });
  });

  it("puts an edited rejected entry back to draft and clears the review", async () => {
    tx.timesheetEntry.findMany.mockResolvedValue([entry({ status: "REJECTED" })]);
    await save([input({ minutes: 90 })]);
    expect(tx.timesheetEntry.update).toHaveBeenCalledWith({
      where: { id: "en1" },
      data: expect.objectContaining({
        minutes: 90,
        status: "DRAFT",
        reviewedById: null,
        reviewedAt: null,
        reviewNote: null,
        submittedAt: null,
      }),
    });
  });

  it("runs inside a single transaction", async () => {
    await save([input()]);
    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
  });
});

describe("submitTimesheet", () => {
  const submit = (args: Record<string, unknown> = {}, ctx?: GraphQLContext) =>
    call("submitTimesheet", { weekStart: WEEK, ...args }, ctx);

  it("requires authentication", async () => {
    expect((await failure(submit({}, ctxFor(null)))).extensions.code).toBe("UNAUTHENTICATED");
  });

  it("rejects dates outside the selected week", async () => {
    expect((await failure(submit({ dates: ["2026-03-10"] }))).message).toMatch(/within the selected week/);
  });

  it("refuses to submit future days", async () => {
    const error = await failure(submit({ dates: ["2026-03-06"] }));
    expect(error.message).toMatch(/Future days/);
    expect(tx.timesheetEntry.updateMany).not.toHaveBeenCalled();
  });

  it("reports when there is nothing to submit", async () => {
    expect((await failure(submit())).message).toMatch(/Nothing to submit/);
  });

  it("submits drafts up to today and leaves future drafts alone", async () => {
    tx.timesheetEntry.findMany.mockResolvedValueOnce([{ id: "en1", taskId: "t1" }]);
    await submit();
    const where = tx.timesheetEntry.findMany.mock.calls[0][0].where;
    expect(where.status).toBe("DRAFT");
    expect(where.date).toEqual({ gte: day(WEEK), lte: day("2026-03-04") });
    expect(tx.timesheetEntry.updateMany).toHaveBeenCalledWith({
      where: { id: { in: ["en1"] }, status: "DRAFT" },
      data: { status: "SUBMITTED", submittedAt: expect.any(Date) },
    });
  });

  it("records one event per task with the number of days submitted", async () => {
    tx.timesheetEntry.findMany.mockResolvedValueOnce([
      { id: "a", taskId: "t1" },
      { id: "b", taskId: "t1" },
      { id: "c", taskId: "t2" },
    ]);
    await submit({ dates: ["2026-03-02", "2026-03-03"] });
    expect(tx.timesheetEvent.createMany).toHaveBeenCalledWith({
      data: [
        expect.objectContaining({ taskId: "t1", days: 2, action: "SUBMITTED", actorId: "e1" }),
        expect.objectContaining({ taskId: "t2", days: 1, action: "SUBMITTED", actorId: "e1" }),
      ],
    });
  });

  it("notifies only the direct manager and eligible project managers, excluding descendants", async () => {
    vi.mocked(managerOf).mockResolvedValue("manager");
    tx.employee.findMany.mockResolvedValue([
      { id: "e1", managerId: "manager" },
      { id: "report", managerId: "e1" },
      { id: "manager", managerId: null },
    ]);
    tx.projectMember.findMany.mockResolvedValue([{ employeeId: "pm" }, { employeeId: "manager" }, { employeeId: "report" }, { employeeId: "e1" }]);
    tx.timesheetEntry.findMany.mockResolvedValueOnce([{ id: "a", taskId: "t1" }]);
    await submit();
    expect(tx.projectMember.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({ project: { tasks: { some: { id: { in: ["t1"] }, kind: { not: "LEARNING" } } } } }),
    }));
    expect(notify).toHaveBeenCalledWith(tx, expect.objectContaining({
      recipientIds: ["manager", "pm"], type: "TIMESHEET_SUBMITTED", link: "/timesheets/queue",
    }));
  });
});

describe("reviewTimesheet", () => {
  const review = (over: Record<string, unknown> = {}, ctx?: GraphQLContext) =>
    call("reviewTimesheet", { employeeId: "e2", weekStart: WEEK, taskId: "t1", approve: true, ...over }, ctx);

  it("requires authentication", async () => {
    expect((await failure(review({}, ctxFor(null)))).extensions.code).toBe("UNAUTHENTICATED");
  });

  it.each([undefined, "", "  ", "no"])("requires a note of at least 3 characters when rejecting (%j)", async (note) => {
    const error = await failure(review({ approve: false, note }));
    expect(error.extensions.code).toBe("BAD_USER_INPUT");
    expect(tx.timesheetEntry.updateMany).not.toHaveBeenCalled();
  });

  it("rejects notes longer than 500 characters", async () => {
    expect((await failure(review({ approve: false, note: "x".repeat(501) }))).extensions.code).toBe("BAD_USER_INPUT");
  });

  it("does not reveal anything to someone who is not an approver", async () => {
    tx.timesheetEntry.findMany.mockResolvedValue([]);
    const error = await failure(review());
    expect(error.extensions.code).toBe("FORBIDDEN");
    expect(tx.timesheetEntry.updateMany).not.toHaveBeenCalled();
  });

  it("explains when an approver finds nothing left to review", async () => {
    tx.timesheetEntry.findMany.mockResolvedValueOnce([]).mockResolvedValueOnce([{ status: "APPROVED" }]);
    expect((await failure(review())).message).toMatch(/entries are approved/);
  });

  it("always applies the not-your-own-time rule to the lookup", async () => {
    tx.timesheetEntry.findMany.mockResolvedValue([]);
    await failure(review({ employeeId: "e1" }));
    const where = tx.timesheetEntry.findMany.mock.calls[0][0].where;
    expect(JSON.stringify(where)).toContain('"employeeId":{"not":"e1"}');
  });

  it("excludes reporting ancestors from project-based approval", async () => {
    tx.employee.findMany.mockResolvedValue([
      { id: "e1", managerId: "boss" },
      { id: "boss", managerId: null },
    ]);
    tx.timesheetEntry.findMany.mockResolvedValue([]);
    await failure(review({ employeeId: "boss" }));
    expect(JSON.stringify(tx.timesheetEntry.findMany.mock.calls[0][0].where)).toContain('"employeeId":{"notIn":["boss"]}');
    expect(tx.timesheetEntry.updateMany).not.toHaveBeenCalled();
  });

  it("approves submitted entries and records the reviewer", async () => {
    tx.timesheetEntry.findMany.mockResolvedValue([{ id: "a" }, { id: "b" }]);
    tx.timesheetEntry.updateMany.mockResolvedValue({ count: 2 });
    await expect(review()).resolves.toBe(2);
    expect(tx.timesheetEntry.updateMany).toHaveBeenCalledWith({
      where: { id: { in: ["a", "b"] }, status: "SUBMITTED" },
      data: { status: "APPROVED", reviewedById: "e1", reviewedAt: expect.any(Date), reviewNote: null },
    });
    expect(tx.timesheetEvent.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ action: "APPROVED", days: 2, actorId: "e1", employeeId: "e2" }),
    });
    expect(notify).not.toHaveBeenCalled();
    expect(publishNotificationRefresh).toHaveBeenCalledWith(tx, ["e2"]);
  });

  it("rejects with the trimmed note", async () => {
    tx.timesheetEntry.findMany.mockResolvedValue([{ id: "a" }]);
    await review({ approve: false, note: "  Needs detail  " });
    expect(tx.timesheetEntry.updateMany).toHaveBeenCalledWith({
      where: expect.anything(),
      data: expect.objectContaining({ status: "REJECTED", reviewNote: "Needs detail" }),
    });
    expect(notify).toHaveBeenCalledWith(tx, expect.objectContaining({
      recipientIds: ["e2"], type: "TIMESHEET_REJECTED", body: expect.stringContaining("Needs detail"),
    }));
  });

  it("fails when another reviewer got there first", async () => {
    tx.timesheetEntry.findMany.mockResolvedValue([{ id: "a" }, { id: "b" }]);
    tx.timesheetEntry.updateMany.mockResolvedValue({ count: 1 });
    expect((await failure(review())).message).toMatch(/reviewed by someone else/);
    expect(tx.timesheetEvent.create).not.toHaveBeenCalled();
  });
});
