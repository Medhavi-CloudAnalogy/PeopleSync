import { userResolvers } from "./auth/user.resolver";
import { companyResolvers } from "./org/company.resolver";
import { departmentResolvers } from "./org/department.resolver";
import { designationResolvers } from "./org/designation.resolver";
import { locationResolvers } from "./org/location.resolver";
import { teamResolvers } from "./org/team.resolver";
import { auditResolvers } from "./system/audit.resolver";
import { employeeResolvers } from "./employee/employee.resolver";
import { emergencyContactResolvers } from "./employee/emergency-contact.resolver";
import { bankAccountResolvers } from "./employee/bank-account.resolver";
import { dashboardResolvers } from "./system/dashboard.resolver";
import {attendanceResolvers} from "./attendance/attendance.resolver";

export const resolvers = {
  // Combine employee fields with emergency-contact and bank-account resolvers.
  Employee: {
    ...employeeResolvers.Employee,
    ...emergencyContactResolvers.Employee,
    ...bankAccountResolvers.Employee,
  },
  BankAccount: bankAccountResolvers.BankAccount,
  Query: {
    ...userResolvers.Query,
    ...companyResolvers.Query,
    ...departmentResolvers.Query,
    ...designationResolvers.Query,
    ...locationResolvers.Query,
    ...teamResolvers.Query,
    ...auditResolvers.Query,
    ...employeeResolvers.Query,
    // Register dashboard query fields.
    ...dashboardResolvers.Query,
    ...attendanceResolvers.Query,
  },
  Mutation: {
    ...companyResolvers.Mutation,
    ...departmentResolvers.Mutation,
    ...designationResolvers.Mutation,
    ...locationResolvers.Mutation,
    ...teamResolvers.Mutation,
    ...employeeResolvers.Mutation,
    ...emergencyContactResolvers.Mutation,
    ...bankAccountResolvers.Mutation,
    ...attendanceResolvers.Mutation,
  },
};