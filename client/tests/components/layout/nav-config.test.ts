import { describe, expect, it } from "vitest";
import { MY_SPACE, isActivePath, isVisible } from "@/components/layout/nav-config";

const finances = MY_SPACE.find((i) => i.label === "My Finances")!;

describe("My Finances navigation entry", () => {
  it("is a real link, not a coming-soon placeholder", () => {
    expect(finances.placeholder).toBeFalsy();
    expect(finances.href).toBe("/my-finances");
  });

  it.each(["EMPLOYEE", "MANAGER", "HR", "ADMIN"] as const)("is visible to %s", (role) => {
    expect(isVisible(finances, role)).toBe(true);
  });

  it("is hidden from Super Admin, who has no employee profile", () => {
    expect(isVisible(finances, "SUPER_ADMIN")).toBe(false);
  });

  it.each(["/my-finances", "/my-finances/summary", "/my-finances/my-pay/payslips"])("is active on %s", (path) => {
    expect(isActivePath(path, finances.href)).toBe(true);
  });

  it("is not active on an unrelated path that shares a prefix", () => {
    expect(isActivePath("/my-finances-archive", finances.href)).toBe(false);
  });
});
