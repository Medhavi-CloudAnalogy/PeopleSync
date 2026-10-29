import { beforeEach, describe, expect, it, vi } from "vitest";
import { countPendingApprovals } from "../../src/utils/approvals";
import { makeCtx } from "../helpers/leave-fixtures";

const prisma = {
  leaveRequest: { count: vi.fn() },
  regularizationRequest: { count: vi.fn() },
};

const count = (role: string, viewer: string | null = "e1") =>
  countPendingApprovals(makeCtx(prisma, role, viewer), role as never);

beforeEach(() => {
  prisma.leaveRequest.count.mockReset().mockResolvedValue(0);
  prisma.regularizationRequest.count.mockReset().mockResolvedValue(0);
});

describe("countPendingApprovals", () => {
  it("returns 0 without querying when the user has no employee profile", async () => {
    expect(await count("HR", null)).toBe(0);
    expect(prisma.leaveRequest.count).not.toHaveBeenCalled();
    expect(prisma.regularizationRequest.count).not.toHaveBeenCalled();
  });

  it("returns 0 for roles that cannot approve anything", async () => {
    expect(await count("EMPLOYEE")).toBe(0);
    expect(prisma.leaveRequest.count).not.toHaveBeenCalled();
  });

  it("limits managers to pending requests from their direct reports, excluding their own", async () => {
    prisma.leaveRequest.count.mockResolvedValue(2);
    prisma.regularizationRequest.count.mockResolvedValue(3);

    expect(await count("MANAGER", "m1")).toBe(5);

    const where = {
      status: "PENDING",
      employeeId: { not: "m1" },
      employee: { managerId: "m1" },
    };
    expect(prisma.leaveRequest.count).toHaveBeenCalledWith({ where });
    expect(prisma.regularizationRequest.count).toHaveBeenCalledWith({ where });
  });

  it.each(["SUPER_ADMIN", "ADMIN", "HR"])("counts organisation-wide for %s", async (role) => {
    prisma.leaveRequest.count.mockResolvedValue(4);
    prisma.regularizationRequest.count.mockResolvedValue(1);

    expect(await count(role, "h1")).toBe(5);

    expect(prisma.regularizationRequest.count).toHaveBeenCalledWith({
      where: { status: "PENDING", employeeId: { not: "h1" } },
    });
  });

  it("lets privileged users also see leave rejected by a manager (HR can override it)", async () => {
    await count("HR", "h1");

    expect(prisma.leaveRequest.count).toHaveBeenCalledWith({
      where: {
        employeeId: { not: "h1" },
        OR: [
          { status: "PENDING" },
          { status: "REJECTED", reviewedBy: { is: { user: { is: { role: "MANAGER" } } } } },
        ],
      },
    });
  });
});
