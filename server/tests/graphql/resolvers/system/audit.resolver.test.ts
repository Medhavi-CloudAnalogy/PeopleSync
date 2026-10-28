import { beforeEach, describe, expect, it } from "vitest";
import { auditResolvers } from "../../../../src/graphql/resolvers/system/audit.resolver";
import { codeOf, createPrismaMock, ctxFor, run } from "../../../helpers/attorg-mocks";

const { prisma, reset } = createPrismaMock();
const auditLogs = auditResolvers.Query.auditLogs;

const row = (over: Record<string, unknown> = {}) => ({
  id: "a1",
  action: "team.create",
  entity: "Team",
  entityId: "t1",
  changes: { name: "Core" },
  actor: { email: "admin@example.com" },
  createdAt: new Date("2026-10-01T08:30:00.000Z"),
  ...over,
});

const call = (args: unknown = {}, role: string | null = "ADMIN") => run(auditLogs, args, ctxFor(prisma, role));
const findArgs = () => prisma.auditLog.findMany.mock.calls[0][0];

beforeEach(() => {
  reset();
  prisma.auditLog.findMany.mockResolvedValue([row()]);
  prisma.auditLog.count.mockResolvedValue(1);
});

describe("auditLogs access", () => {
  it("requires authentication", async () => {
    expect(await codeOf(call({}, null))).toBe("UNAUTHENTICATED");
  });

  it.each(["HR", "MANAGER", "EMPLOYEE"])("is forbidden for %s", async (role) => {
    expect(await codeOf(call({}, role))).toBe("FORBIDDEN");
    expect(prisma.auditLog.findMany).not.toHaveBeenCalled();
  });

  it.each(["ADMIN", "SUPER_ADMIN"])("is allowed for %s", async (role) => {
    await expect(call({}, role)).resolves.toMatchObject({ total: 1 });
  });
});

describe("auditLogs query", () => {
  it("returns newest first with default paging and the actor email included", async () => {
    await call();
    expect(findArgs()).toEqual({
      where: {},
      orderBy: { createdAt: "desc" },
      skip: 0,
      take: 20,
      include: { actor: { select: { email: true } } },
    });
  });

  it("filters by trimmed entity", async () => {
    await call({ entity: " Team " });
    expect(findArgs().where).toEqual({ entity: "Team" });
  });

  it.each([null, "", "   "])("ignores a blank entity %j", async (entity) => {
    await call({ entity });
    expect(findArgs().where).toEqual({});
  });

  it("searches the action case-insensitively", async () => {
    await call({ search: "create" });
    expect(findArgs().where).toEqual({ action: { contains: "create", mode: "insensitive" } });
  });

  it("combines entity and search and counts with the same filter", async () => {
    await call({ entity: "Team", search: "update" });
    const where = { entity: "Team", action: { contains: "update", mode: "insensitive" } };
    expect(findArgs().where).toEqual(where);
    expect(prisma.auditLog.count).toHaveBeenCalledWith({ where });
  });

  it("applies page and pageSize", async () => {
    const result = await call({ page: 4, pageSize: 25 });
    expect(findArgs()).toMatchObject({ skip: 75, take: 25 });
    expect(result).toMatchObject({ page: 4, pageSize: 25 });
  });

  it.each([{ page: 0 }, { pageSize: 101 }, { entity: "x".repeat(51) }, { search: "x".repeat(101) }])(
    "rejects %j",
    async (args) => {
      expect(await codeOf(call(args))).toBe("BAD_USER_INPUT");
      expect(prisma.auditLog.findMany).not.toHaveBeenCalled();
    },
  );
});

describe("auditLogs result mapping", () => {
  it("maps rows to the GraphQL shape with JSON changes and ISO dates", async () => {
    const result = await call();
    expect(result).toEqual({
      items: [
        {
          id: "a1",
          action: "team.create",
          entity: "Team",
          entityId: "t1",
          changes: JSON.stringify({ name: "Core" }),
          actorEmail: "admin@example.com",
          createdAt: "2026-10-01T08:30:00.000Z",
        },
      ],
      total: 1,
      page: 1,
      pageSize: 20,
    });
  });

  it("returns null changes and actorEmail when absent", async () => {
    prisma.auditLog.findMany.mockResolvedValue([row({ changes: null, actor: null })]);
    const { items } = await call();
    expect(items[0]).toMatchObject({ changes: null, actorEmail: null });
  });

  it("returns an empty page", async () => {
    prisma.auditLog.findMany.mockResolvedValue([]);
    prisma.auditLog.count.mockResolvedValue(0);
    expect(await call()).toEqual({ items: [], total: 0, page: 1, pageSize: 20 });
  });
});
