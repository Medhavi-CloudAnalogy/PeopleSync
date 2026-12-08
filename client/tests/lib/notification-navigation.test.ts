import { expect, it } from "vitest";
import { ADMIN, isVisible, modeForPath, MY_SPACE, ROLE_NAV } from "@/components/layout/nav-config";

it("shows attendance reviews only to reviewers in role and admin navigation", () => {
  const roleNav = ROLE_NAV.find((item) => item.href === "/attendance/regularizations");
  const admin = ADMIN.flatMap((section) => section.items).find((item) => item.href === "/attendance/regularizations");
  expect(roleNav).toBeDefined();
  expect(admin).toBeDefined();
  for (const item of [roleNav!, admin!]) {
    expect(isVisible(item, "MANAGER")).toBe(true);
    expect(isVisible(item, "HR")).toBe(true);
    expect(isVisible(item, "EMPLOYEE")).toBe(false);
  }
});

it("keeps role-specific links out of the default sidebar and selects the matching workspace by route", () => {
  expect(MY_SPACE.some((item) => item.href === "/timesheets/team")).toBe(false);
  expect(modeForPath("/dashboard", "MANAGER")).toBe("my-space");
  expect(modeForPath("/timesheets/team", "MANAGER")).toBe("role");
  expect(modeForPath("/timesheets/team", "ADMIN")).toBe("admin");
});
