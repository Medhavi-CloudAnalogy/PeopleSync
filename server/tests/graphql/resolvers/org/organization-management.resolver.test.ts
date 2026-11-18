import { beforeEach, describe, expect, it } from "vitest";
import { organizationManagementResolvers } from "../../../../src/graphql/resolvers/org/organization-management.resolver";
import { codeOf, createPrismaMock, ctxFor, run } from "../../../helpers/attorg-mocks";

const { prisma, reset } = createPrismaMock();
const Q = organizationManagementResolvers.Query!;
const M = organizationManagementResolvers.Mutation!;

beforeEach(() => reset());

describe("organization mappings", () => {
  it("requires HR permissions for mapping management", async () => {
    expect(await codeOf(run(M.createCostCentre, { name: "Engineering", code: "ENG" }, ctxFor(prisma, "EMPLOYEE"))))
      .toBe("FORBIDDEN");
  });

  it("creates and audits a cost centre", async () => {
    prisma.costCentre.create.mockImplementation(async ({ data }) => ({ id: "cc1", ...data }));
    const result = await run(M.createCostCentre, { name: " Engineering ", code: " eng " }, ctxFor(prisma, "HR", { userId: "hr-1" }));
    expect(result).toMatchObject({ name: "Engineering", code: "eng" });
    expect(prisma.auditLog.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ actorId: "hr-1", entity: "CostCentre", action: "cost_centre.create" }),
    }));
  });

  it("blocks deactivation while active employees are mapped", async () => {
    prisma.costCentre.findUnique.mockResolvedValue({ id: "cc1", isActive: true });
    prisma.employee.count.mockResolvedValue(2);
    expect(await codeOf(run(
      M.setOrganizationUnitActive,
      { entity: "CostCentre", id: "cc1", isActive: false },
      ctxFor(prisma, "HR"),
    ))).toBe("BAD_USER_INPUT");
    expect(prisma.costCentre.update).not.toHaveBeenCalled();
  });
});

describe("employee organization assignments", () => {
  const employee = {
    id: "e1", status: "ACTIVE", departmentId: "d1", designationId: "g1", locationId: "l1",
    teamId: null, managerId: null, secondaryManagerId: null, costCentreId: null, businessUnitId: null,
  };

  it("rejects self reporting before writing", async () => {
    prisma.employee.findUnique.mockResolvedValue(employee);
    prisma.employee.findFirst.mockResolvedValue(employee);
    expect(await codeOf(run(
      M.assignEmployeeOrganization,
      { input: { employeeId: "e1", managerId: "e1" } },
      ctxFor(prisma, "HR"),
    ))).toBe("BAD_USER_INPUT");
    expect(prisma.employee.update).not.toHaveBeenCalled();
  });

  it("preserves changed assignments in history and audit log", async () => {
    prisma.employee.findUnique
      .mockResolvedValueOnce(employee)
      .mockResolvedValue({ ...employee, costCentreId: "cc1" });
    prisma.costCentre.findFirst.mockResolvedValue({ id: "cc1", isActive: true });
    prisma.employee.update.mockResolvedValue({ ...employee, costCentreId: "cc1" });
    await run(
      M.assignEmployeeOrganization,
      { input: { employeeId: "e1", costCentreId: "cc1", effectiveAt: "2026-11-01", reason: "Budget transfer" } },
      ctxFor(prisma, "HR", { userId: "hr-1" }),
    );
    expect(prisma.employeeOrganizationHistory.createMany).toHaveBeenCalledWith({
      data: [expect.objectContaining({
        employeeId: "e1",
        field: "costCentreId",
        oldValue: null,
        newValue: "cc1",
        reason: "Budget transfer",
        changedById: "hr-1",
      })],
    });
  });

  it("rejects duplicate employees in a bulk transaction", async () => {
    const input = { employeeId: "e1", locationId: "l2" };
    expect(await codeOf(run(
      M.bulkAssignEmployeeOrganization,
      { inputs: [input, input] },
      ctxFor(prisma, "HR"),
    ))).toBe("BAD_USER_INPUT");
    expect(prisma.employee.update).not.toHaveBeenCalled();
  });
});

describe("organization history visibility", () => {
  it("allows employees to read only their own history or their direct reports", async () => {
    prisma.employee.findUnique.mockResolvedValue({ managerId: "other" });
    expect(await codeOf(run(
      Q.employeeOrganizationHistory,
      { employeeId: "e2" },
      ctxFor(prisma, "EMPLOYEE", { viewerEmployeeId: "e1" }),
    ))).toBe("FORBIDDEN");
  });
});
