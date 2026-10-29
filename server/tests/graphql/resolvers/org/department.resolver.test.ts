import { beforeEach, describe, expect, it } from "vitest";
import { departmentResolvers } from "../../../../src/graphql/resolvers/org/department.resolver";
import { codeOf, createPrismaMock, ctxFor, failure, run } from "../../../helpers/attorg-mocks";

const { prisma, reset } = createPrismaMock();
const Q = departmentResolvers.Query;
const M = departmentResolvers.Mutation;

const dept = (over: Record<string, unknown> = {}) => ({ id: "d1", name: "Engineering", parentId: null, isActive: true, ...over });

beforeEach(() => {
  reset();
});

describe("departments query", () => {
  const list = (args: unknown = {}, role: string | null = "EMPLOYEE") => run(Q.departments, args, ctxFor(prisma, role));
  const findArgs = () => prisma.department.findMany.mock.calls[0][0];
  beforeEach(() => {
    prisma.department.findMany.mockResolvedValue([dept()]);
    prisma.department.count.mockResolvedValue(1);
  });

  it("requires authentication", async () => {
    expect(await codeOf(list({}, null))).toBe("UNAUTHENTICATED");
  });

  it("lists active departments alphabetically with default paging", async () => {
    const result = await list();
    expect(findArgs()).toEqual({ where: { isActive: true }, orderBy: { name: "asc" }, skip: 0, take: 20 });
    expect(result).toEqual({ items: [dept()], total: 1, page: 1, pageSize: 20 });
  });

  it("applies the search term to name, case-insensitively, using the same filter for the count", async () => {
    await list({ search: " eng " });
    const where = { isActive: true, name: { contains: "eng", mode: "insensitive" } };
    expect(findArgs().where).toEqual(where);
    expect(prisma.department.count).toHaveBeenCalledWith({ where });
  });

  it("ignores a blank search", async () => {
    await list({ search: "   " });
    expect(findArgs().where).toEqual({ isActive: true });
  });

  it("applies page and pageSize", async () => {
    await list({ page: 3, pageSize: 50 });
    expect(findArgs()).toMatchObject({ skip: 100, take: 50 });
  });

  it.each([{ page: 0 }, { page: 1.5 }, { pageSize: 101 }, { search: "x".repeat(101) }])("rejects %j", async (args) => {
    expect(await codeOf(list(args))).toBe("BAD_USER_INPUT");
    expect(prisma.department.findMany).not.toHaveBeenCalled();
  });
});

describe("createDepartment", () => {
  const create = (args: unknown, role: string | null = "HR", opts = {}) =>
    run(M.createDepartment, args, ctxFor(prisma, role, opts));
  beforeEach(() => {
    prisma.department.create.mockImplementation(async ({ data }) => dept({ id: "new", ...data }));
  });

  it("requires authentication", async () => {
    expect(await codeOf(create({ name: "Sales" }, null))).toBe("UNAUTHENTICATED");
  });

  it.each(["EMPLOYEE", "MANAGER"])("is forbidden for %s", async (role) => {
    expect(await codeOf(create({ name: "Sales" }, role))).toBe("FORBIDDEN");
    expect(prisma.department.create).not.toHaveBeenCalled();
  });

  it.each(["HR", "ADMIN", "SUPER_ADMIN"])("is allowed for %s", async (role) => {
    await expect(create({ name: "Sales" }, role)).resolves.toMatchObject({ name: "Sales" });
  });

  it.each([{ name: "" }, { name: " a " }, { name: "x".repeat(101) }, {}, { name: "Sales", parentId: "" }])(
    "rejects invalid args %j",
    async (args) => {
      expect(await codeOf(create(args))).toBe("BAD_USER_INPUT");
      expect(prisma.department.create).not.toHaveBeenCalled();
    },
  );

  it("trims the name and creates a top-level department", async () => {
    await create({ name: "  Sales  " });
    expect(prisma.department.findUnique).not.toHaveBeenCalled();
    expect(prisma.department.create).toHaveBeenCalledWith({ data: { name: "Sales", parentId: null } });
  });

  it("verifies the parent exists", async () => {
    prisma.department.findUnique.mockResolvedValue(null);
    const err = await failure(create({ name: "Sales", parentId: "nope" }));
    expect(err.extensions.code).toBe("BAD_USER_INPUT");
    expect(err.message).toMatch(/parent department not found/i);
    expect(prisma.department.create).not.toHaveBeenCalled();
  });

  it("creates a child department under an existing parent", async () => {
    prisma.department.findUnique.mockResolvedValue(dept());
    await create({ name: "Platform", parentId: "d1" });
    expect(prisma.department.create).toHaveBeenCalledWith({ data: { name: "Platform", parentId: "d1" } });
  });

  it("writes an audit log in the same transaction", async () => {
    await create({ name: "Sales" }, "ADMIN", { userId: "admin-1" });
    expect(prisma.auditLog.create).toHaveBeenCalledWith({
      data: {
        actorId: "admin-1",
        action: "department.create",
        entity: "Department",
        entityId: "new",
        changes: { name: "Sales", parentId: null },
      },
    });
  });

  it("maps a unique-name violation to BAD_USER_INPUT", async () => {
    prisma.department.create.mockRejectedValue({ code: "P2002" });
    const err = await failure(create({ name: "Sales" }));
    expect(err.extensions.code).toBe("BAD_USER_INPUT");
    expect(err.message).toMatch(/already exists/i);
  });

  it("does not hide other database errors", async () => {
    const boom = new Error("connection lost");
    prisma.department.create.mockRejectedValue(boom);
    await expect(create({ name: "Sales" })).rejects.toBe(boom);
  });
});

describe("updateDepartment", () => {
  const update = (args: unknown, role: string | null = "HR", opts = {}) =>
    run(M.updateDepartment, args, ctxFor(prisma, role, opts));
  beforeEach(() => {
    prisma.department.findFirst.mockResolvedValue(dept());
    prisma.department.update.mockImplementation(async ({ data }) => dept(data));
  });

  it("requires authentication and an HR role", async () => {
    expect(await codeOf(update({ id: "d1", name: "New" }, null))).toBe("UNAUTHENTICATED");
    expect(await codeOf(update({ id: "d1", name: "New" }, "MANAGER"))).toBe("FORBIDDEN");
  });

  it.each([{ id: "", name: "New" }, { id: "d1", name: "x" }, { name: "New" }])("rejects invalid args %j", async (args) => {
    expect(await codeOf(update(args))).toBe("BAD_USER_INPUT");
  });

  it("fails when the department is missing or inactive", async () => {
    prisma.department.findFirst.mockResolvedValue(null);
    const err = await failure(update({ id: "gone", name: "New" }));
    expect(err.extensions.code).toBe("BAD_USER_INPUT");
    expect(err.message).toMatch(/not found/i);
    expect(prisma.department.findFirst).toHaveBeenCalledWith({ where: { id: "gone", isActive: true } });
    expect(prisma.department.update).not.toHaveBeenCalled();
  });

  it("renames the department and audits the before/after names", async () => {
    const result = await update({ id: "d1", name: " Product " }, "HR", { userId: "hr-user" });
    expect(prisma.department.update).toHaveBeenCalledWith({ where: { id: "d1" }, data: { name: "Product" } });
    expect(result.name).toBe("Product");
    expect(prisma.auditLog.create.mock.calls[0][0].data).toMatchObject({
      actorId: "hr-user",
      action: "department.update",
      changes: { name: { from: "Engineering", to: "Product" } },
    });
  });

  it("maps a unique-name violation to BAD_USER_INPUT", async () => {
    prisma.department.update.mockRejectedValue({ code: "P2002" });
    expect((await failure(update({ id: "d1", name: "Taken" }))).message).toMatch(/already exists/i);
  });

  it("does not hide other database errors", async () => {
    const boom = new Error("db");
    prisma.department.update.mockRejectedValue(boom);
    await expect(update({ id: "d1", name: "Taken" })).rejects.toBe(boom);
  });
});
