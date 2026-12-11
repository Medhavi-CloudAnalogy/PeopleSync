import { beforeEach, describe, expect, it } from "vitest";
import { userResolvers } from "../../../../src/graphql/resolvers/auth/user.resolver";
import { codeOf, createPrismaMock, ctxFor, run } from "../../../helpers/attorg-mocks";

const { prisma, reset } = createPrismaMock();
beforeEach(reset);
const me = (role: string | null, userId?: string) => {
  const ctx = ctxFor(prisma, role, { userId });
  return { ctx, call: async () => run(userResolvers.Query.me, {}, ctx) };
};

describe("me query", () => {
  it("rejects unauthenticated callers", async () => {
    expect(await codeOf(me(null).call())).toBe("UNAUTHENTICATED");
  });

  it.each(["SUPER_ADMIN", "ADMIN", "HR", "MANAGER", "EMPLOYEE"])("returns the current user for %s", async (role) => {
    const { ctx, call } = me(role, "u9");
    const result = await call();
    expect(result).toBe(ctx.user);
    expect(result).toMatchObject({ id: "u9", role });
  });
});

describe("User.employee field", () => {
  it("returns the authenticated user's employee profile with a full name", async () => {
    const employee = { id: "e1", firstName: "Ada", lastName: "Lovelace" };
    const ctx = ctxFor(prisma, "EMPLOYEE", { userId: "u1" });
    prisma.employee.findUnique.mockResolvedValue(employee);

    const profile = await userResolvers.User.employee(ctx.user!, {}, ctx);

    expect(prisma.employee.findUnique).toHaveBeenCalledWith({
      where: { userId: "u1" },
      select: { id: true, firstName: true, lastName: true },
    });
    expect(profile).toEqual({ ...employee, fullName: "Ada Lovelace" });
  });

  it("does not return another user's employee profile", async () => {
    const ctx = ctxFor(prisma, "EMPLOYEE", { userId: "u1" });
    const otherUser = ctxFor(prisma, "EMPLOYEE", { userId: "u2" }).user!;

    await expect(userResolvers.User.employee(otherUser, {}, ctx)).resolves.toBeNull();
    expect(prisma.employee.findUnique).not.toHaveBeenCalled();
  });
});
