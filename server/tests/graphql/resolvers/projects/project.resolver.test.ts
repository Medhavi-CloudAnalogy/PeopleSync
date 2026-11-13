import type { GraphQLError } from "graphql";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { GraphQLContext } from "../../../../src/graphql/context";
import { projectResolvers } from "../../../../src/graphql/resolvers/projects/project.resolver";
import { notify } from "../../../../src/utils/notifications";

const settings = vi.hoisted(() => ({ projectMembershipNotifications: false }));
vi.mock("../../../../src/config", () => ({ default: settings }));
vi.mock("../../../../src/utils/notifications", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../../../src/utils/notifications")>()),
  notify: vi.fn(async () => 0),
}));

const tx = {
  project: { create: vi.fn(), update: vi.fn(), updateMany: vi.fn(), findUnique: vi.fn(), findUniqueOrThrow: vi.fn(), findMany: vi.fn(), count: vi.fn() },
  projectMember: { findUnique: vi.fn(), findMany: vi.fn(), upsert: vi.fn(), deleteMany: vi.fn() },
  projectTask: { create: vi.fn(), update: vi.fn(), findUnique: vi.fn() },
  timesheetEntry: { count: vi.fn() },
  employee: { findUnique: vi.fn() },
  auditLog: { create: vi.fn() },
  $queryRaw: vi.fn(),
};
const prisma = {
  ...tx,
  $transaction: vi.fn(async (arg: unknown) => (typeof arg === "function" ? (arg as (t: typeof tx) => unknown)(tx) : Promise.all(arg as unknown[]))),
};

const ctxFor = (role: string | null, employeeId: string | null = "e1") =>
  ({
    prisma,
    user: role ? { id: "u1", role } : null,
    getViewerEmployeeId: async () => employeeId,
  }) as unknown as GraphQLContext;

type Resolver = (...a: unknown[]) => Promise<unknown>;
const mutation = (name: string, args: unknown, ctx: GraphQLContext) =>
  (projectResolvers.Mutation[name as keyof typeof projectResolvers.Mutation] as unknown as Resolver)(null, args, ctx);
const query = (name: string, args: unknown, ctx: GraphQLContext) =>
  (projectResolvers.Query[name as keyof typeof projectResolvers.Query] as unknown as Resolver)(null, args, ctx);

const failure = async (p: Promise<unknown>) => {
  try {
    await p;
  } catch (e) {
    return e as GraphQLError;
  }
  throw new Error("expected the call to fail");
};

const row = (over: Record<string, unknown> = {}) => ({
  id: "p1", code: "APO", name: "Apollo", clientName: null, status: "ACTIVE",
  startsOn: null, endsOn: null, members: [], tasks: [],
  createdAt: new Date("2026-03-01T00:00:00Z"), updatedAt: new Date("2026-03-02T00:00:00Z"),
  createdBy: { email: "hr@x.io" }, updatedBy: { email: "hr@x.io" },
  ...over,
});
const uniqueError = () => Object.assign(new Error("unique"), { code: "P2002" });
const auditActions = () => tx.auditLog.create.mock.calls.map((c) => (c[0] as { data: { action: string } }).data.action);

beforeEach(() => {
  settings.projectMembershipNotifications = false;
  vi.clearAllMocks();
  for (const [name, group] of Object.entries(tx)) {
    if (name === "$queryRaw") (group as ReturnType<typeof vi.fn>).mockReset().mockResolvedValue([]);
    else for (const fn of Object.values(group)) (fn as ReturnType<typeof vi.fn>).mockReset();
  }
  prisma.$transaction.mockClear();
  tx.project.findUniqueOrThrow.mockResolvedValue(row());
  tx.project.findUnique.mockResolvedValue({ id: "p1", name: "Apollo", code: "APO", _count: { tasks: 0 } });
  tx.project.findMany.mockResolvedValue([]);
  tx.project.update.mockResolvedValue({ id: "p1" });
  tx.employee.findUnique.mockResolvedValue({ status: "ACTIVE" });
  tx.projectTask.findUnique.mockResolvedValue({ projectId: "p1", kind: "BILLABLE" });
  tx.timesheetEntry.count.mockResolvedValue(0);
  tx.projectMember.upsert.mockResolvedValue({ role: "MEMBER" });
  tx.projectMember.deleteMany.mockResolvedValue({ count: 1 });
});

describe("createProject", () => {
  const create = (input: Record<string, unknown>, ctx = ctxFor("HR")) => mutation("createProject", { input }, ctx);

  it("requires authentication", async () => {
    expect((await failure(create({ name: "Apollo" }, ctxFor(null)))).extensions.code).toBe("UNAUTHENTICATED");
  });

  it.each(["MANAGER", "EMPLOYEE"])("is forbidden for %s", async (role) => {
    expect((await failure(create({ name: "Apollo" }, ctxFor(role)))).extensions.code).toBe("FORBIDDEN");
    expect(tx.project.create).not.toHaveBeenCalled();
  });

  it.each([
    ["a one-character name", { name: "A" }],
    ["a name over 100 characters", { name: "x".repeat(101) }],
    ["a malformed date", { name: "Apollo", startsOn: "01/02/2026" }],
    ["an end date before the start date", { name: "Apollo", startsOn: "2026-05-10", endsOn: "2026-05-01" }],
  ])("rejects %s", async (_label, input) => {
    expect((await failure(create(input))).extensions.code).toBe("BAD_USER_INPUT");
    expect(tx.project.create).not.toHaveBeenCalled();
  });

  it("allocates and stores a code under the database lock", async () => {
    tx.project.findMany.mockResolvedValue([{ code: "CA-IN-0001-PC01", clientName: "Internal Projects" }]);
    tx.project.create.mockResolvedValue({ id: "p1" });
    const result = (await create({ name: " Apollo ", clientName: "Internal Projects", startsOn: "2026-01-01" })) as Record<string, unknown>;

    const data = tx.project.create.mock.calls[0][0].data;
    expect(data).toMatchObject({ code: "CA-IN-0001-PC02", name: "Apollo", createdById: "u1", updatedById: "u1" });
    expect(data.startsOn).toEqual(new Date("2026-01-01T00:00:00.000Z"));
    expect(prisma.$queryRaw).toHaveBeenCalledOnce();
    expect(prisma.$queryRaw.mock.calls[0][0].join("")).toBe("SELECT pg_advisory_xact_lock(1346454343)::text");
    expect(auditActions()).toHaveLength(1);
    expect(result).toMatchObject({ createdBy: "hr@x.io", createdAt: "2026-03-01T00:00:00.000Z" });
  });

  it("derives a new client code and increments the client number after existing projects", async () => {
    tx.project.findMany.mockResolvedValue([{ code: "CA-CI-0239-PC01", clientName: "Arkham Solutions" }]);
    tx.project.create.mockResolvedValue({ id: "p1" });

    await create({ name: "Apollo", clientName: "Acme Consulting" });

    expect(tx.project.create.mock.calls[0][0].data.code).toBe("CA-AC-0240-PC01");
  });

  it("explains a duplicate code", async () => {
    tx.project.create.mockRejectedValue(uniqueError());
    expect((await failure(create({ name: "Apollo" }))).extensions.code).toBe("BAD_USER_INPUT");
  });
});

describe("updateProject", () => {
  const update = (input: Record<string, unknown>, ctx = ctxFor("ADMIN")) => mutation("updateProject", { id: "p1", input }, ctx);

  it("is forbidden for non-admin roles", async () => {
    expect((await failure(update({ name: "Apollo 2" }, ctxFor("MANAGER")))).extensions.code).toBe("FORBIDDEN");
  });

  it("reports a missing project", async () => {
    tx.project.findUnique.mockResolvedValue(null);
    expect((await failure(update({ name: "Apollo" }))).extensions.code).toBe("NOT_FOUND");
  });

  it("does not allow updates to replace the generated code", async () => {
    await update({ name: "Apollo 2" });
    const data = tx.project.update.mock.calls[0][0].data;
    expect(data).toMatchObject({ name: "Apollo 2", updatedById: "u1" });
    expect(data).not.toHaveProperty("code");
  });

  it("allows other edits when tasks exist and records who updated", async () => {
    tx.project.findUnique.mockResolvedValue({ code: "APO", _count: { tasks: 2 } });
    await update({ name: "Apollo 2" });

    const data = tx.project.update.mock.calls[0][0].data;
    expect(data).toMatchObject({ name: "Apollo 2", updatedById: "u1" });
    expect(data).not.toHaveProperty("createdById");
    expect(auditActions()).toHaveLength(1);
  });
});

describe("setProjectStatus", () => {
  it("is forbidden for non-admin roles", async () => {
    expect((await failure(mutation("setProjectStatus", { id: "p1", status: "CLOSED" }, ctxFor("MANAGER")))).extensions.code).toBe("FORBIDDEN");
  });

  it("rejects an unknown status", async () => {
    expect((await failure(mutation("setProjectStatus", { id: "p1", status: "DONE" }, ctxFor("HR")))).extensions.code).toBe("BAD_USER_INPUT");
  });

  it("changes the status, records the actor and audits it", async () => {
    tx.project.updateMany.mockResolvedValue({ count: 1 });
    await mutation("setProjectStatus", { id: "p1", status: "ON_HOLD" }, ctxFor("SUPER_ADMIN"));
    expect(tx.project.updateMany).toHaveBeenCalledWith({ where: { id: "p1" }, data: { status: "ON_HOLD", updatedById: "u1" } });
    expect(auditActions()).toHaveLength(1);
  });

  it("reports a missing project", async () => {
    tx.project.updateMany.mockResolvedValue({ count: 0 });
    expect((await failure(mutation("setProjectStatus", { id: "p1", status: "CLOSED" }, ctxFor("HR")))).extensions.code).toBe("NOT_FOUND");
  });
});

describe("project queries", () => {
  it("requires authentication", async () => {
    expect((await failure(query("projects", {}, ctxFor(null)))).extensions.code).toBe("UNAUTHENTICATED");
  });

  it("shows every project to HR", async () => {
    tx.project.findMany.mockResolvedValue([row()]);
    tx.project.count.mockResolvedValue(1);
    const page = (await query("projects", { search: "apo", status: "ACTIVE" }, ctxFor("HR"))) as { total: number };

    const where = tx.project.findMany.mock.calls[0][0].where;
    expect(where.status).toBe("ACTIVE");
    expect(where.members).toBeUndefined();
    expect(page.total).toBe(1);
  });

  it("limits a manager to projects they manage", async () => {
    tx.project.findMany.mockResolvedValue([]);
    tx.project.count.mockResolvedValue(0);
    await query("projects", {}, ctxFor("MANAGER", "e7"));
    expect(tx.project.findMany.mock.calls[0][0].where.members).toEqual({ some: { employeeId: "e7", role: "MANAGER" } });
  });

  it("denies a project to someone who does not manage it", async () => {
    tx.projectMember.findUnique.mockResolvedValue({ role: "MEMBER" });
    expect((await failure(query("project", { id: "p1" }, ctxFor("EMPLOYEE")))).extensions.code).toBe("FORBIDDEN");
  });

  it("returns a project with dates formatted for the client", async () => {
    tx.project.findUnique.mockResolvedValue(row({ startsOn: new Date("2026-01-01T00:00:00Z") }));
    const project = (await query("project", { id: "p1" }, ctxFor("HR"))) as Record<string, unknown>;
    expect(project).toMatchObject({ id: "p1", startsOn: "2026-01-01", endsOn: null });
  });
});

describe("member allocation", () => {
  const set = (args: Record<string, unknown>, ctx: GraphQLContext) => mutation("setProjectMember", { projectId: "p1", employeeId: "e2", ...args }, ctx);

  it("lets HR add a member with the default role and touches the project", async () => {
    await set({}, ctxFor("HR"));
    expect(tx.projectMember.upsert.mock.calls[0][0]).toMatchObject({ create: { projectId: "p1", employeeId: "e2", role: "MEMBER" } });
    expect(tx.project.update.mock.calls[0][0].data).toEqual({ updatedById: "u1" });
    expect(auditActions()).toHaveLength(1);
    expect(notify).not.toHaveBeenCalled();
  });

  it("notifies an assigned employee when enabled", async () => {
    settings.projectMembershipNotifications = true;
    tx.projectMember.findUnique.mockResolvedValue(null);
    await set({}, ctxFor("HR"));
    expect(notify).toHaveBeenCalledWith(tx, expect.objectContaining({
      type: "PROJECT_ASSIGNED", recipientIds: ["e2"], actorEmployeeId: "e1",
      body: expect.stringContaining("Apollo"), link: "/me/timesheet/projects-allocated",
    }));
  });

  it("notifies role changes but not unchanged roles", async () => {
    settings.projectMembershipNotifications = true;
    tx.projectMember.findUnique.mockResolvedValue({ role: "MEMBER" });
    tx.projectMember.upsert.mockResolvedValue({ role: "MANAGER" });
    await set({ role: "MANAGER" }, ctxFor("HR"));
    expect(notify).toHaveBeenCalledWith(tx, expect.objectContaining({ type: "PROJECT_ROLE_CHANGED", body: expect.stringContaining("manager") }));
    vi.mocked(notify).mockClear();
    tx.projectMember.findUnique.mockResolvedValue({ role: "MANAGER" });
    await set({ role: "MANAGER" }, ctxFor("HR"));
    expect(notify).not.toHaveBeenCalled();
  });

  it("notifies only an actual removal", async () => {
    settings.projectMembershipNotifications = true;
    await mutation("removeProjectMember", { projectId: "p1", employeeId: "e2" }, ctxFor("ADMIN"));
    expect(notify).toHaveBeenCalledWith(tx, expect.objectContaining({ type: "PROJECT_REMOVED", recipientIds: ["e2"] }));
    vi.mocked(notify).mockClear();
    tx.projectMember.deleteMany.mockResolvedValue({ count: 0 });
    await mutation("removeProjectMember", { projectId: "p1", employeeId: "e2" }, ctxFor("ADMIN"));
    expect(notify).not.toHaveBeenCalled();
  });

  it("lets a project manager change a role", async () => {
    tx.projectMember.findUnique.mockResolvedValue({ role: "MANAGER" });
    await set({ role: "MANAGER" }, ctxFor("MANAGER"));
    expect(tx.projectMember.upsert.mock.calls[0][0].update).toEqual({ role: "MANAGER" });
  });

  it("stops a plain member and an unlinked user from managing allocations", async () => {
    tx.projectMember.findUnique.mockResolvedValue({ role: "MEMBER" });
    expect((await failure(set({}, ctxFor("EMPLOYEE")))).extensions.code).toBe("FORBIDDEN");
    expect((await failure(set({}, ctxFor("MANAGER", null)))).extensions.code).toBe("FORBIDDEN");
    expect(tx.projectMember.upsert).not.toHaveBeenCalled();
  });

  it("rejects an invalid role", async () => {
    expect((await failure(set({ role: "OWNER" }, ctxFor("HR")))).extensions.code).toBe("BAD_USER_INPUT");
  });

  it("rejects exited or unknown employees", async () => {
    tx.employee.findUnique.mockResolvedValueOnce({ status: "EXITED" });
    expect((await failure(set({}, ctxFor("HR")))).extensions.code).toBe("BAD_USER_INPUT");
    tx.employee.findUnique.mockResolvedValueOnce(null);
    expect((await failure(set({}, ctxFor("HR")))).extensions.code).toBe("BAD_USER_INPUT");
  });

  it("removes a member with an audit row and denies non-managers", async () => {
    await mutation("removeProjectMember", { projectId: "p1", employeeId: "e2" }, ctxFor("ADMIN"));
    expect(tx.projectMember.deleteMany).toHaveBeenCalledWith({ where: { projectId: "p1", employeeId: "e2" } });
    expect(auditActions()).toHaveLength(1);

    tx.projectMember.findUnique.mockResolvedValue(null);
    expect((await failure(mutation("removeProjectMember", { projectId: "p1", employeeId: "e2" }, ctxFor("EMPLOYEE")))).extensions.code).toBe("FORBIDDEN");
  });
});

describe("task CRUD", () => {
  const create = (input: Record<string, unknown>, ctx = ctxFor("HR")) => mutation("createProjectTask", { projectId: "p1", input }, ctx);

  it("generates the next task code and records creator and updater", async () => {
    tx.project.findUnique.mockResolvedValue({ code: "APO", _count: { tasks: 2 } });
    tx.projectTask.create.mockResolvedValue({ id: "t3", code: "APO-3" });

    await create({ name: " Design " });

    expect(tx.projectTask.create.mock.calls[0][0].data).toMatchObject({
      projectId: "p1", code: "APO-3", name: "Design", kind: "BILLABLE", createdById: "u1", updatedById: "u1",
    });
    expect(auditActions()).toHaveLength(1);
  });

  it.each([
    ["a one-character name", { name: "a" }],
    ["an unknown kind", { name: "Design", kind: "OTHER" }],
  ])("rejects %s", async (_l, input) => {
    expect((await failure(create(input))).extensions.code).toBe("BAD_USER_INPUT");
  });

  it("lets a project manager add tasks but not a plain member", async () => {
    tx.project.findUnique.mockResolvedValue({ code: "APO", _count: { tasks: 0 } });
    tx.projectTask.create.mockResolvedValue({ id: "t1", code: "APO-1" });
    tx.projectMember.findUnique.mockResolvedValue({ role: "MANAGER" });
    await create({ name: "Design" }, ctxFor("MANAGER"));

    tx.projectMember.findUnique.mockResolvedValue({ role: "MEMBER" });
    expect((await failure(create({ name: "Design" }, ctxFor("EMPLOYEE")))).extensions.code).toBe("FORBIDDEN");
  });

  it("explains a duplicate task name and a missing project", async () => {
    tx.projectTask.create.mockRejectedValue(uniqueError());
    expect((await failure(create({ name: "Design" }))).extensions.code).toBe("BAD_USER_INPUT");

    tx.project.findUnique.mockResolvedValueOnce(null);
    expect((await failure(create({ name: "Design" }))).extensions.code).toBe("NOT_FOUND");
  });

  const update = (input: Record<string, unknown>, ctx = ctxFor("HR")) => mutation("updateProjectTask", { id: "t1", input }, ctx);

  it("updates a task and records the updater", async () => {
    await update({ name: "Development", kind: "LEARNING" });
    expect(tx.projectTask.update.mock.calls[0][0].data).toEqual({ name: "Development", updatedById: "u1", kind: "LEARNING" });
    expect(auditActions()).toHaveLength(1);
  });

  it("refuses to change the kind once time is logged but allows a rename", async () => {
    tx.timesheetEntry.count.mockResolvedValue(3);
    expect((await failure(update({ name: "Dev", kind: "LEARNING" }))).extensions.code).toBe("BAD_USER_INPUT");
    expect(tx.projectTask.update).not.toHaveBeenCalled();

    await update({ name: "Dev", kind: "BILLABLE" });
    expect(tx.projectTask.update).toHaveBeenCalled();
  });

  it("reports a missing task and enforces access", async () => {
    tx.projectTask.findUnique.mockResolvedValueOnce(null);
    expect((await failure(update({ name: "Dev" }))).extensions.code).toBe("NOT_FOUND");

    tx.projectMember.findUnique.mockResolvedValue(null);
    expect((await failure(update({ name: "Dev" }, ctxFor("EMPLOYEE")))).extensions.code).toBe("FORBIDDEN");
  });

  it("deactivates a task with an audit row and checks access first", async () => {
    await mutation("setProjectTaskActive", { id: "t1", isActive: false }, ctxFor("HR"));
    expect(tx.projectTask.update).toHaveBeenCalledWith({ where: { id: "t1" }, data: { isActive: false, updatedById: "u1" } });
    expect(auditActions()).toHaveLength(1);

    tx.projectMember.findUnique.mockResolvedValue({ role: "MEMBER" });
    expect((await failure(mutation("setProjectTaskActive", { id: "t1", isActive: true }, ctxFor("EMPLOYEE")))).extensions.code).toBe("FORBIDDEN");
  });
});
