import { GraphQLError } from "graphql";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import type { GraphQLContext } from "../../src/graphql/context";
import { requireAuth, requireRole, requireSelfOrRole } from "../../src/utils/guards";
import { pageInput, parseInput } from "../../src/utils/validation";

const ctxFor = (user: { id: string; role: string } | null) => ({ user }) as unknown as GraphQLContext;
const codeOf = (fn: () => unknown) => {
  try {
    fn();
  } catch (e) {
    return (e as GraphQLError).extensions?.code;
  }
  return null;
};

describe("guards", () => {
  it("requireAuth rejects anonymous callers", () => {
    expect(codeOf(() => requireAuth(ctxFor(null)))).toBe("UNAUTHENTICATED");
  });
  it("requireAuth returns the user", () => {
    expect(requireAuth(ctxFor({ id: "u1", role: "HR" }))).toMatchObject({ id: "u1" });
  });
  it("requireRole allows listed roles only", () => {
    expect(requireRole(ctxFor({ id: "u1", role: "ADMIN" }), "ADMIN", "HR")).toMatchObject({ id: "u1" });
    expect(codeOf(() => requireRole(ctxFor({ id: "u1", role: "EMPLOYEE" }), "ADMIN", "HR"))).toBe("FORBIDDEN");
    expect(codeOf(() => requireRole(ctxFor(null), "ADMIN"))).toBe("UNAUTHENTICATED");
  });
  it("requireSelfOrRole allows the owner or a privileged role", () => {
    expect(requireSelfOrRole(ctxFor({ id: "u1", role: "EMPLOYEE" }), "u1", "HR")).toMatchObject({ id: "u1" });
    expect(requireSelfOrRole(ctxFor({ id: "u2", role: "HR" }), "u1", "HR")).toMatchObject({ id: "u2" });
    expect(codeOf(() => requireSelfOrRole(ctxFor({ id: "u2", role: "EMPLOYEE" }), "u1", "HR"))).toBe("FORBIDDEN");
  });
});

describe("parseInput", () => {
  const schema = z.object({ name: z.string().min(1), age: z.number().int() });

  it("returns parsed data", () => {
    expect(parseInput(schema, { name: "A", age: 3 })).toEqual({ name: "A", age: 3 });
  });
  it("throws BAD_USER_INPUT with per-field errors", () => {
    try {
      parseInput(schema, { name: "", age: 1.5 });
      expect.unreachable();
    } catch (e) {
      const err = e as GraphQLError;
      expect(err.extensions.code).toBe("BAD_USER_INPUT");
      expect(Object.keys(err.extensions.fields as object).sort()).toEqual(["age", "name"]);
    }
  });
});

describe("pageInput", () => {
  it("applies defaults", () => {
    expect(parseInput(pageInput, {})).toEqual({ page: 1, pageSize: 20, search: undefined });
  });
  it("trims search and turns blanks into undefined", () => {
    expect(parseInput(pageInput, { search: "  med " }).search).toBe("med");
    expect(parseInput(pageInput, { search: "   " }).search).toBeUndefined();
  });
  it("rejects out-of-range paging", () => {
    expect(() => parseInput(pageInput, { page: 0 })).toThrow("Invalid input");
    expect(() => parseInput(pageInput, { pageSize: 101 })).toThrow("Invalid input");
  });
});
