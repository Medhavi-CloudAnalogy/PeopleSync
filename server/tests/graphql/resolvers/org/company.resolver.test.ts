import type { GraphQLError } from "graphql";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { GraphQLContext } from "../../../../src/graphql/context";
import { companyResolvers } from "../../../../src/graphql/resolvers/org/company.resolver";

const prisma = {
  company: {
    findFirst: vi.fn(),
    update: vi.fn(),
  },
};

const ctxFor = (role: string | null) =>
  ({ prisma, user: role ? { id: "u1", role } : null }) as unknown as GraphQLContext;

const update = (role: string | null, args: unknown) =>
  (companyResolvers.Mutation.updateCompany as (...a: unknown[]) => Promise<unknown>)(null, args, ctxFor(role));

const failure = async (p: Promise<unknown>) => {
  try {
    await p;
  } catch (e) {
    return e as GraphQLError;
  }
  throw new Error("expected the call to fail");
};

beforeEach(() => {
  prisma.company.findFirst.mockReset().mockResolvedValue({ id: "c1", name: "Old" });
  prisma.company.update.mockReset().mockImplementation(async ({ data }) => ({ id: "c1", ...data }));
});

describe("updateCompany", () => {
  it("requires authentication", async () => {
    expect((await failure(update(null, { name: "Acme" }))).extensions.code).toBe("UNAUTHENTICATED");
    expect(prisma.company.update).not.toHaveBeenCalled();
  });

  it("is limited to admins", async () => {
    expect((await failure(update("HR", { name: "Acme" }))).extensions.code).toBe("FORBIDDEN");
    expect(prisma.company.update).not.toHaveBeenCalled();
  });

  it("rejects blank or oversized names before touching the database", async () => {
    for (const name of ["", "   ", "x".repeat(151)]) {
      expect((await failure(update("ADMIN", { name }))).extensions.code).toBe("BAD_USER_INPUT");
    }
    expect(prisma.company.update).not.toHaveBeenCalled();
  });

  it("trims values and stores a blank legal name as null", async () => {
    await update("SUPER_ADMIN", { name: "  Acme  ", legalName: "   " });
    expect(prisma.company.update).toHaveBeenCalledWith({
      where: { id: "c1" },
      data: { name: "Acme", legalName: null },
    });
  });

  it("saves the legal name when provided", async () => {
    await update("ADMIN", { name: "Acme", legalName: " Acme Pvt Ltd " });
    expect(prisma.company.update).toHaveBeenCalledWith({
      where: { id: "c1" },
      data: { name: "Acme", legalName: "Acme Pvt Ltd" },
    });
  });
});
