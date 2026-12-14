import { describe, expect, it } from "vitest";
import { employeeResolvers } from "../../../../src/graphql/resolvers/employee/employee.resolver";
import { createPrismaMock, ctxFor } from "../../../helpers/attorg-mocks";

const { prisma, reset } = createPrismaMock();

describe("Employee.secondLevelManager", () => {
  it("returns the direct manager's manager", async () => {
    reset();
    prisma.employee.findUnique.mockResolvedValue({
      manager: {
        id: "manager-2",
        employeeCode: "EMP-0002",
        firstName: "Taylor",
        lastName: "Manager",
      },
    });

    const result = await Reflect.apply(employeeResolvers.Employee.secondLevelManager, null, [
      { managerId: "manager-1" },
      {},
      ctxFor(prisma, "EMPLOYEE"),
    ]);

    expect(result).toEqual({
      id: "manager-2",
      employeeCode: "EMP-0002",
      firstName: "Taylor",
      lastName: "Manager",
    });
    expect(prisma.employee.findUnique).toHaveBeenCalledWith({
      where: { id: "manager-1" },
      select: {
        manager: {
          select: { id: true, employeeCode: true, firstName: true, lastName: true },
        },
      },
    });
  });

  it("returns null without querying when no direct manager exists", async () => {
    reset();

    const result = await Reflect.apply(employeeResolvers.Employee.secondLevelManager, null, [
      { managerId: null },
      {},
      ctxFor(prisma, "EMPLOYEE"),
    ]);

    expect(result).toBeNull();
    expect(prisma.employee.findUnique).not.toHaveBeenCalled();
  });
});
