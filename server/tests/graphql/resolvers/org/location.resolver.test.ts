import { beforeEach, describe, expect, it } from "vitest";
import { locationResolvers } from "../../../../src/graphql/resolvers/org/location.resolver";
import { codeOf, createPrismaMock, ctxFor, failure, run } from "../../../helpers/attorg-mocks";

const { prisma, reset } = createPrismaMock();
const Q = locationResolvers.Query;
const M = locationResolvers.Mutation;

const loc = (over: Record<string, unknown> = {}) => ({
  id: "l1",
  name: "HQ",
  address: "1 Main St",
  city: "Pune",
  country: "India",
  isActive: true,
  ...over,
});

beforeEach(() => {
  reset();
});

describe("locations query", () => {
  const list = (args: unknown = {}, role: string | null = "EMPLOYEE") => run(Q.locations, args, ctxFor(prisma, role));
  const findArgs = () => prisma.location.findMany.mock.calls[0][0];
  beforeEach(() => {
    prisma.location.findMany.mockResolvedValue([loc()]);
    prisma.location.count.mockResolvedValue(1);
  });

  it("requires authentication", async () => {
    expect(await codeOf(list({}, null))).toBe("UNAUTHENTICATED");
  });

  it("lists active locations by name with default paging", async () => {
    expect(await list()).toEqual({ items: [loc()], total: 1, page: 1, pageSize: 20 });
    expect(findArgs()).toEqual({ where: { isActive: true }, orderBy: { name: "asc" }, skip: 0, take: 20 });
  });

  it("searches across name and city and counts with the same filter", async () => {
    await list({ search: "pun" });
    const where = {
      isActive: true,
      OR: [
        { name: { contains: "pun", mode: "insensitive" } },
        { city: { contains: "pun", mode: "insensitive" } },
      ],
    };
    expect(findArgs().where).toEqual(where);
    expect(prisma.location.count).toHaveBeenCalledWith({ where });
  });

  it("applies page and pageSize", async () => {
    await list({ page: 2, pageSize: 30 });
    expect(findArgs()).toMatchObject({ skip: 30, take: 30 });
  });

  it.each([{ page: 0 }, { pageSize: 101 }])("rejects %j", async (args) => {
    expect(await codeOf(list(args))).toBe("BAD_USER_INPUT");
  });
});

describe("createLocation", () => {
  const create = (args: unknown, role: string | null = "HR", opts = {}) =>
    run(M.createLocation, args, ctxFor(prisma, role, opts));
  beforeEach(() => {
    prisma.location.create.mockImplementation(async ({ data }) => loc({ id: "new", ...data }));
  });

  it("requires authentication and an HR role", async () => {
    expect(await codeOf(create({ name: "HQ" }, null))).toBe("UNAUTHENTICATED");
    expect(await codeOf(create({ name: "HQ" }, "EMPLOYEE"))).toBe("FORBIDDEN");
    expect(await codeOf(create({ name: "HQ" }, "MANAGER"))).toBe("FORBIDDEN");
  });

  it.each([
    { name: "H" },
    { name: "x".repeat(101) },
    { name: "HQ", address: "x".repeat(256) },
    { name: "HQ", city: "x".repeat(101) },
    { name: "HQ", country: "x".repeat(101) },
  ])("rejects invalid args %j", async (args) => {
    expect(await codeOf(create(args))).toBe("BAD_USER_INPUT");
    expect(prisma.location.create).not.toHaveBeenCalled();
  });

  it("turns omitted and blank optional fields into null", async () => {
    await create({ name: "HQ", city: "   " });
    expect(prisma.location.create).toHaveBeenCalledWith({
      data: { name: "HQ", address: null, city: null, country: null },
    });
  });

  it("trims all text fields", async () => {
    await create({ name: " HQ ", address: " 1 Main ", city: " Pune ", country: " India " });
    expect(prisma.location.create.mock.calls[0][0].data).toEqual({
      name: "HQ",
      address: "1 Main",
      city: "Pune",
      country: "India",
    });
  });

  it("audits creation", async () => {
    await create({ name: "HQ", city: "Pune" }, "ADMIN", { userId: "admin-1" });
    expect(prisma.auditLog.create.mock.calls[0][0].data).toEqual({
      actorId: "admin-1",
      action: "location.create",
      entity: "Location",
      entityId: "new",
      changes: { name: "HQ", address: null, city: "Pune", country: null },
    });
  });

  it("maps a unique-name violation to BAD_USER_INPUT", async () => {
    prisma.location.create.mockRejectedValue({ code: "P2002" });
    const err = await failure(create({ name: "HQ" }));
    expect(err.extensions.code).toBe("BAD_USER_INPUT");
    expect(err.message).toMatch(/already exists/i);
  });

  it("does not hide other database errors", async () => {
    const boom = new Error("db");
    prisma.location.create.mockRejectedValue(boom);
    await expect(create({ name: "HQ" })).rejects.toBe(boom);
  });
});

describe("updateLocation", () => {
  const update = (args: unknown, role: string | null = "HR", opts = {}) =>
    run(M.updateLocation, args, ctxFor(prisma, role, opts));
  beforeEach(() => {
    prisma.location.findFirst.mockResolvedValue(loc());
    prisma.location.update.mockImplementation(async ({ data }) => loc(data));
  });

  it("requires authentication and an HR role", async () => {
    expect(await codeOf(update({ id: "l1", name: "HQ" }, null))).toBe("UNAUTHENTICATED");
    expect(await codeOf(update({ id: "l1", name: "HQ" }, "EMPLOYEE"))).toBe("FORBIDDEN");
  });

  it("requires an id", async () => {
    expect(await codeOf(update({ name: "HQ" }))).toBe("BAD_USER_INPUT");
  });

  it("fails when the location is missing or inactive", async () => {
    prisma.location.findFirst.mockResolvedValue(null);
    expect((await failure(update({ id: "gone", name: "HQ" }))).message).toMatch(/not found/i);
    expect(prisma.location.findFirst).toHaveBeenCalledWith({ where: { id: "gone", isActive: true } });
    expect(prisma.location.update).not.toHaveBeenCalled();
  });

  it("never lets the id leak into the update data", async () => {
    await update({ id: "l1", name: "Campus", city: "Mumbai" });
    expect(prisma.location.update).toHaveBeenCalledWith({
      where: { id: "l1" },
      data: { name: "Campus", address: null, city: "Mumbai", country: null },
    });
  });

  it("audits before/after for every field", async () => {
    await update({ id: "l1", name: "Campus", address: "2 Side St", city: "Mumbai", country: "India" }, "HR", { userId: "hr-user" });
    expect(prisma.auditLog.create.mock.calls[0][0].data).toMatchObject({
      actorId: "hr-user",
      action: "location.update",
      entityId: "l1",
      changes: {
        name: { from: "HQ", to: "Campus" },
        address: { from: "1 Main St", to: "2 Side St" },
        city: { from: "Pune", to: "Mumbai" },
        country: { from: "India", to: "India" },
      },
    });
  });

  it("maps a unique-name violation to BAD_USER_INPUT", async () => {
    prisma.location.update.mockRejectedValue({ code: "P2002" });
    expect((await failure(update({ id: "l1", name: "Taken" }))).message).toMatch(/already exists/i);
  });

  it("does not hide other database errors", async () => {
    const boom = new Error("db");
    prisma.location.update.mockRejectedValue(boom);
    await expect(update({ id: "l1", name: "Taken" })).rejects.toBe(boom);
  });
});
