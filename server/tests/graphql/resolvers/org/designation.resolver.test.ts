import { beforeEach, describe, expect, it } from "vitest";
import { designationResolvers } from "../../../../src/graphql/resolvers/org/designation.resolver";
import { codeOf, createPrismaMock, ctxFor, failure, run } from "../../../helpers/attorg-mocks";

const { prisma, reset } = createPrismaMock();
const Q = designationResolvers.Query;
const M = designationResolvers.Mutation;

const desig = (over: Record<string, unknown> = {}) => ({ id: "g1", title: "Engineer", level: 3, isActive: true, ...over });

beforeEach(() => {
  reset();
});

describe("designations query", () => {
  const list = (args: unknown = {}, role: string | null = "EMPLOYEE") => run(Q.designations, args, ctxFor(prisma, role));
  const findArgs = () => prisma.designation.findMany.mock.calls[0][0];
  beforeEach(() => {
    prisma.designation.findMany.mockResolvedValue([desig()]);
    prisma.designation.count.mockResolvedValue(1);
  });

  it("requires authentication", async () => {
    expect(await codeOf(list({}, null))).toBe("UNAUTHENTICATED");
  });

  it("lists active designations by level (nulls last) then title", async () => {
    const result = await list();
    expect(findArgs()).toEqual({
      where: { isActive: true },
      orderBy: [{ level: { sort: "asc", nulls: "last" } }, { title: "asc" }],
      skip: 0,
      take: 20,
    });
    expect(result).toEqual({ items: [desig()], total: 1, page: 1, pageSize: 20 });
  });

  it("searches by title and counts with the same filter", async () => {
    await list({ search: "eng" });
    const where = { isActive: true, title: { contains: "eng", mode: "insensitive" } };
    expect(findArgs().where).toEqual(where);
    expect(prisma.designation.count).toHaveBeenCalledWith({ where });
  });

  it("applies page and pageSize", async () => {
    await list({ page: 2, pageSize: 5 });
    expect(findArgs()).toMatchObject({ skip: 5, take: 5 });
  });

  it.each([{ page: -1 }, { pageSize: 500 }])("rejects %j", async (args) => {
    expect(await codeOf(list(args))).toBe("BAD_USER_INPUT");
  });
});

describe("createDesignation", () => {
  const create = (args: unknown, role: string | null = "HR", opts = {}) =>
    run(M.createDesignation, args, ctxFor(prisma, role, opts));
  beforeEach(() => {
    prisma.designation.create.mockImplementation(async ({ data }) => desig({ id: "new", ...data }));
  });

  it("requires authentication and an HR role", async () => {
    expect(await codeOf(create({ title: "Lead" }, null))).toBe("UNAUTHENTICATED");
    expect(await codeOf(create({ title: "Lead" }, "EMPLOYEE"))).toBe("FORBIDDEN");
    expect(await codeOf(create({ title: "Lead" }, "MANAGER"))).toBe("FORBIDDEN");
  });

  it.each([
    { title: "L" },
    { title: "x".repeat(101) },
    { title: "Lead", level: 0 },
    { title: "Lead", level: 51 },
    { title: "Lead", level: 1.5 },
    { title: "Lead", level: "high" },
  ])("rejects invalid args %j", async (args) => {
    expect(await codeOf(create(args))).toBe("BAD_USER_INPUT");
    expect(prisma.designation.create).not.toHaveBeenCalled();
  });

  it("stores a null level when none is given", async () => {
    await create({ title: "  Lead  " });
    expect(prisma.designation.create).toHaveBeenCalledWith({ data: { title: "Lead", level: null } });
  });

  it("accepts the level bounds 1 and 50", async () => {
    await create({ title: "Intern", level: 1 });
    await create({ title: "CEO", level: 50 });
    expect(prisma.designation.create).toHaveBeenCalledTimes(2);
  });

  it("audits creation", async () => {
    await create({ title: "Lead", level: 4 }, "ADMIN", { userId: "admin-1" });
    expect(prisma.auditLog.create.mock.calls[0][0].data).toEqual({
      actorId: "admin-1",
      action: "designation.create",
      entity: "Designation",
      entityId: "new",
      changes: { title: "Lead", level: 4 },
    });
  });

  it("maps a unique-title violation to BAD_USER_INPUT", async () => {
    prisma.designation.create.mockRejectedValue({ code: "P2002" });
    const err = await failure(create({ title: "Lead" }));
    expect(err.extensions.code).toBe("BAD_USER_INPUT");
    expect(err.message).toMatch(/already exists/i);
  });

  it("does not hide other database errors", async () => {
    const boom = new Error("db");
    prisma.designation.create.mockRejectedValue(boom);
    await expect(create({ title: "Lead" })).rejects.toBe(boom);
  });
});

describe("updateDesignation", () => {
  const update = (args: unknown, role: string | null = "HR", opts = {}) =>
    run(M.updateDesignation, args, ctxFor(prisma, role, opts));
  beforeEach(() => {
    prisma.designation.findFirst.mockResolvedValue(desig());
    prisma.designation.update.mockImplementation(async ({ data }) => desig(data));
  });

  it("requires authentication and an HR role", async () => {
    expect(await codeOf(update({ id: "g1", title: "Lead" }, null))).toBe("UNAUTHENTICATED");
    expect(await codeOf(update({ id: "g1", title: "Lead" }, "EMPLOYEE"))).toBe("FORBIDDEN");
  });

  it("requires an id", async () => {
    expect(await codeOf(update({ title: "Lead" }))).toBe("BAD_USER_INPUT");
  });

  it("fails when the designation is missing or inactive", async () => {
    prisma.designation.findFirst.mockResolvedValue(null);
    expect((await failure(update({ id: "gone", title: "Lead" }))).message).toMatch(/not found/i);
    expect(prisma.designation.findFirst).toHaveBeenCalledWith({ where: { id: "gone", isActive: true } });
    expect(prisma.designation.update).not.toHaveBeenCalled();
  });

  it("updates title and level and audits both before/after values", async () => {
    await update({ id: "g1", title: "Senior Engineer", level: 5 }, "HR", { userId: "hr-user" });
    expect(prisma.designation.update).toHaveBeenCalledWith({
      where: { id: "g1" },
      data: { title: "Senior Engineer", level: 5 },
    });
    expect(prisma.auditLog.create.mock.calls[0][0].data).toMatchObject({
      actorId: "hr-user",
      action: "designation.update",
      changes: { title: { from: "Engineer", to: "Senior Engineer" }, level: { from: 3, to: 5 } },
    });
  });

  it("clears the level when it is omitted", async () => {
    await update({ id: "g1", title: "Engineer" });
    expect(prisma.designation.update.mock.calls[0][0].data.level).toBeNull();
  });

  it("maps a unique-title violation to BAD_USER_INPUT", async () => {
    prisma.designation.update.mockRejectedValue({ code: "P2002" });
    expect((await failure(update({ id: "g1", title: "Taken" }))).message).toMatch(/already exists/i);
  });

  it("does not hide other database errors", async () => {
    const boom = new Error("db");
    prisma.designation.update.mockRejectedValue(boom);
    await expect(update({ id: "g1", title: "Taken" })).rejects.toBe(boom);
  });
});
