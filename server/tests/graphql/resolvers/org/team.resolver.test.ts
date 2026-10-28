import { beforeEach, describe, expect, it } from "vitest";
import { teamResolvers } from "../../../../src/graphql/resolvers/org/team.resolver";
import { codeOf, createPrismaMock, ctxFor, failure, run } from "../../../helpers/attorg-mocks";

const { prisma, reset } = createPrismaMock();
const Q = teamResolvers.Query;
const M = teamResolvers.Mutation;

const team = (over: Record<string, unknown> = {}) => ({
  id: "t1",
  name: "Platform",
  departmentId: "d1",
  isActive: true,
  department: { id: "d1", name: "Engineering" },
  ...over,
});

beforeEach(() => {
  reset();
});

describe("teams query", () => {
  const list = (args: unknown = {}, role: string | null = "EMPLOYEE") => run(Q.teams, args, ctxFor(prisma, role));
  const findArgs = () => prisma.team.findMany.mock.calls[0][0];
  beforeEach(() => {
    prisma.team.findMany.mockResolvedValue([team()]);
    prisma.team.count.mockResolvedValue(1);
  });

  it("requires authentication", async () => {
    expect(await codeOf(list({}, null))).toBe("UNAUTHENTICATED");
  });

  it("lists active teams ordered by department then name, including the department", async () => {
    expect(await list()).toEqual({ items: [team()], total: 1, page: 1, pageSize: 20 });
    expect(findArgs()).toEqual({
      where: { isActive: true },
      orderBy: [{ department: { name: "asc" } }, { name: "asc" }],
      skip: 0,
      take: 20,
      include: { department: true },
    });
  });

  it("filters by department and search together, using the same filter for the count", async () => {
    await list({ departmentId: "d1", search: "plat" });
    const where = { isActive: true, departmentId: "d1", name: { contains: "plat", mode: "insensitive" } };
    expect(findArgs().where).toEqual(where);
    expect(prisma.team.count).toHaveBeenCalledWith({ where });
  });

  it("treats a null department filter as no filter", async () => {
    await list({ departmentId: null });
    expect(findArgs().where).toEqual({ isActive: true });
  });

  it("applies page and pageSize", async () => {
    await list({ page: 5, pageSize: 10 });
    expect(findArgs()).toMatchObject({ skip: 40, take: 10 });
  });

  it.each([{ page: 0 }, { pageSize: 101 }, { departmentId: "x".repeat(51) }])("rejects %j", async (args) => {
    expect(await codeOf(list(args))).toBe("BAD_USER_INPUT");
  });
});

describe("createTeam", () => {
  const create = (args: unknown, role: string | null = "HR", opts = {}) =>
    run(M.createTeam, args, ctxFor(prisma, role, opts));
  beforeEach(() => {
    prisma.department.findFirst.mockResolvedValue({ id: "d1" });
    prisma.team.create.mockImplementation(async ({ data }) => team({ id: "new", ...data }));
  });

  it("requires authentication and an HR role", async () => {
    expect(await codeOf(create({ name: "Platform", departmentId: "d1" }, null))).toBe("UNAUTHENTICATED");
    expect(await codeOf(create({ name: "Platform", departmentId: "d1" }, "EMPLOYEE"))).toBe("FORBIDDEN");
    expect(await codeOf(create({ name: "Platform", departmentId: "d1" }, "MANAGER"))).toBe("FORBIDDEN");
  });

  it.each([{ name: "P", departmentId: "d1" }, { name: "Platform" }, { name: "Platform", departmentId: "" }])(
    "rejects invalid args %j",
    async (args) => {
      expect(await codeOf(create(args))).toBe("BAD_USER_INPUT");
      expect(prisma.department.findFirst).not.toHaveBeenCalled();
    },
  );

  it("requires an active department", async () => {
    prisma.department.findFirst.mockResolvedValue(null);
    const err = await failure(create({ name: "Platform", departmentId: "d9" }));
    expect(err.extensions.code).toBe("BAD_USER_INPUT");
    expect(err.message).toMatch(/department not found/i);
    expect(prisma.department.findFirst).toHaveBeenCalledWith({ where: { id: "d9", isActive: true } });
    expect(prisma.team.create).not.toHaveBeenCalled();
  });

  it("creates the team with a trimmed name and audits it", async () => {
    const result = await create({ name: " Platform ", departmentId: "d1" }, "ADMIN", { userId: "admin-1" });
    expect(prisma.team.create).toHaveBeenCalledWith({
      data: { name: "Platform", departmentId: "d1" },
      include: { department: true },
    });
    expect(result.id).toBe("new");
    expect(prisma.auditLog.create.mock.calls[0][0].data).toEqual({
      actorId: "admin-1",
      action: "team.create",
      entity: "Team",
      entityId: "new",
      changes: { name: "Platform", departmentId: "d1" },
    });
  });

  it("maps a duplicate team name within the department to BAD_USER_INPUT", async () => {
    prisma.team.create.mockRejectedValue({ code: "P2002" });
    const err = await failure(create({ name: "Platform", departmentId: "d1" }));
    expect(err.extensions.code).toBe("BAD_USER_INPUT");
    expect(err.message).toMatch(/already has a team/i);
  });

  it("does not hide other database errors", async () => {
    const boom = new Error("db");
    prisma.team.create.mockRejectedValue(boom);
    await expect(create({ name: "Platform", departmentId: "d1" })).rejects.toBe(boom);
  });
});

describe("updateTeam", () => {
  const update = (args: unknown, role: string | null = "HR", opts = {}) =>
    run(M.updateTeam, args, ctxFor(prisma, role, opts));
  const args = (over: Record<string, unknown> = {}) => ({ id: "t1", name: "Core", departmentId: "d2", ...over });
  beforeEach(() => {
    prisma.team.findFirst.mockResolvedValue(team());
    prisma.department.findFirst.mockResolvedValue({ id: "d2" });
    prisma.team.update.mockImplementation(async ({ data }) => team(data));
  });

  it("requires authentication and an HR role", async () => {
    expect(await codeOf(update(args(), null))).toBe("UNAUTHENTICATED");
    expect(await codeOf(update(args(), "EMPLOYEE"))).toBe("FORBIDDEN");
  });

  it.each([{ id: "" }, { name: "x" }, { departmentId: "" }])("rejects invalid args %j", async (over) => {
    expect(await codeOf(update(args(over)))).toBe("BAD_USER_INPUT");
  });

  it("fails when the team is missing or inactive", async () => {
    prisma.team.findFirst.mockResolvedValue(null);
    expect((await failure(update(args()))).message).toMatch(/team not found/i);
    expect(prisma.team.findFirst).toHaveBeenCalledWith({ where: { id: "t1", isActive: true } });
    expect(prisma.team.update).not.toHaveBeenCalled();
  });

  it("fails when the target department is missing or inactive", async () => {
    prisma.department.findFirst.mockResolvedValue(null);
    expect((await failure(update(args()))).message).toMatch(/department not found/i);
    expect(prisma.team.update).not.toHaveBeenCalled();
  });

  it("renames and moves the team, auditing both changes", async () => {
    await update(args({ name: " Core " }), "HR", { userId: "hr-user" });
    expect(prisma.team.update).toHaveBeenCalledWith({
      where: { id: "t1" },
      data: { name: "Core", departmentId: "d2" },
      include: { department: true },
    });
    expect(prisma.auditLog.create.mock.calls[0][0].data).toMatchObject({
      actorId: "hr-user",
      action: "team.update",
      entityId: "t1",
      changes: { name: { from: "Platform", to: "Core" }, departmentId: { from: "d1", to: "d2" } },
    });
  });

  it("maps a duplicate team name within the department to BAD_USER_INPUT", async () => {
    prisma.team.update.mockRejectedValue({ code: "P2002" });
    expect((await failure(update(args()))).message).toMatch(/already has a team/i);
  });

  it("does not hide other database errors", async () => {
    const boom = new Error("db");
    prisma.team.update.mockRejectedValue(boom);
    await expect(update(args())).rejects.toBe(boom);
  });
});
