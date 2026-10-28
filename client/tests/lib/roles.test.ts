import { describe, expect, it } from "vitest";
import { ADMIN_ROLES, HR_ROLES, REVIEWER_ROLES } from "@/lib/roles";

describe("role groups", () => {
  it("never lets an employee into any privileged group", () => {
    for (const group of [HR_ROLES, ADMIN_ROLES, REVIEWER_ROLES]) expect(group).not.toContain("EMPLOYEE");
  });

  it("nests admin within HR within reviewers", () => {
    expect(ADMIN_ROLES.every((r) => HR_ROLES.includes(r))).toBe(true);
    expect(HR_ROLES.every((r) => REVIEWER_ROLES.includes(r))).toBe(true);
  });

  it("lets managers review but not act as HR", () => {
    expect(REVIEWER_ROLES).toContain("MANAGER");
    expect(HR_ROLES).not.toContain("MANAGER");
  });

  it("keeps HR out of admin-only actions", () => {
    expect(ADMIN_ROLES).not.toContain("HR");
  });
});
