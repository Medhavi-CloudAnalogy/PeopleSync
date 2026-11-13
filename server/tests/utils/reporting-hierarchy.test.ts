import { describe, expect, it, vi } from "vitest";
import type { Prisma } from "@prisma/client";
import { reportingHierarchy } from "../../src/utils/reporting-hierarchy";

function dbFor(employees: { id: string; managerId: string | null }[]) {
  return { employee: { findMany: vi.fn().mockResolvedValue(employees) } } as unknown as Prisma.TransactionClient;
}

describe("reportingHierarchy", () => {
  it("finds all ancestors and descendants without including unrelated employees", async () => {
    const db = dbFor([
      { id: "super", managerId: null },
      { id: "abhishek", managerId: "super" },
      { id: "shree", managerId: "abhishek" },
      { id: "aniket", managerId: "shree" },
      { id: "arvind", managerId: "aniket" },
      { id: "other", managerId: "abhishek" },
    ]);
    expect(await reportingHierarchy(db, "shree")).toEqual({
      ancestors: ["abhishek", "super"],
      descendants: ["aniket", "arvind"],
    });
  });

  it("fails explicitly for a cycle involving the viewer", async () => {
    const db = dbFor([{ id: "a", managerId: "b" }, { id: "b", managerId: "a" }]);
    await expect(reportingHierarchy(db, "a")).rejects.toThrow("Reporting hierarchy contains a cycle");
  });
});
