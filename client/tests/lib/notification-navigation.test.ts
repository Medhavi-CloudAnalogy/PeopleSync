import { expect, it } from "vitest";
import { ADMIN, isVisible, MY_SPACE } from "@/components/layout/nav-config";

it("shows attendance reviews only to reviewers in both navigation modes", () => {
  const mySpace = MY_SPACE.find((item) => item.href === "/attendance/regularizations");
  const admin = ADMIN.flatMap((section) => section.items).find((item) => item.href === "/attendance/regularizations");
  expect(mySpace).toBeDefined();
  expect(admin).toBeDefined();
  for (const item of [mySpace!, admin!]) {
    expect(isVisible(item, "MANAGER")).toBe(true);
    expect(isVisible(item, "HR")).toBe(true);
    expect(isVisible(item, "EMPLOYEE")).toBe(false);
  }
});
