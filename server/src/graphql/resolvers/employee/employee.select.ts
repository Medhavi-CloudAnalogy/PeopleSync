import type { Prisma } from "@prisma/client";

export const employeeInclude = {
  user: { select: { email: true, role: true } },
  department: true,
  designation: true,
  location: true,
  team: true,
  costCentre: true,
  businessUnit: true,
  manager: { select: { id: true, employeeCode: true, firstName: true, lastName: true } },
  secondaryManager: { select: { id: true, employeeCode: true, firstName: true, lastName: true } },
} satisfies Prisma.EmployeeInclude;

export const employeeProfileInclude = {
  ...employeeInclude,
  profileDetails: true,
} satisfies Prisma.EmployeeInclude;
