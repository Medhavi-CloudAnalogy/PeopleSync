import { describe, expect, it, vi } from "vitest";
import { createPrismaMock } from "../helpers/attorg-mocks";
import { reviewerNotificationRecipients, publishNotificationRefresh } from "../../src/utils/notifications";

describe("notification recipients", () => {
  it("uses an active authorized manager for regularization", async () => {
    const { prisma } = createPrismaMock();
    prisma.employee.findUnique.mockResolvedValue({ manager: { id: "m1", status: "ACTIVE", user: { isActive: true, role: "MANAGER" } } });
    expect(await reviewerNotificationRecipients(prisma, "e1")).toEqual(["m1"]);
  });

  it.each([
    null,
    { id: "m1", status: "INACTIVE", user: { isActive: true, role: "MANAGER" } },
    { id: "m1", status: "ACTIVE", user: { isActive: false, role: "MANAGER" } },
    { id: "m1", status: "ACTIVE", user: { isActive: true, role: "EMPLOYEE" } },
  ])("falls back to HR when the manager cannot review", async (manager) => {
    const { prisma } = createPrismaMock();
    prisma.employee.findUnique.mockResolvedValue({ manager });
    prisma.employee.findMany.mockResolvedValue([{ id: "hr1" }]);
    expect(await reviewerNotificationRecipients(prisma, "e1")).toEqual(["hr1"]);
  });

  it("publishes only when there are recipients and deduplicates them", async () => {
    const db = { $queryRaw: vi.fn().mockResolvedValue(1) };
    await publishNotificationRefresh(db, []);
    expect(db.$queryRaw).not.toHaveBeenCalled();
    await publishNotificationRefresh(db, ["e1", "e1", "e2"]);
    expect(db.$queryRaw).toHaveBeenCalledTimes(1);
    const query = db.$queryRaw.mock.calls[0][0];
    expect(query.values).toEqual(["e1", "e2"]);
  });
});
