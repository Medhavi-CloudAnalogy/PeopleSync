import { describe, expect, it } from "vitest";
import { userResolvers } from "../../../../src/graphql/resolvers/auth/user.resolver";
import { codeOf, createPrismaMock, ctxFor, run } from "../../../helpers/attorg-mocks";

const { prisma } = createPrismaMock();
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
