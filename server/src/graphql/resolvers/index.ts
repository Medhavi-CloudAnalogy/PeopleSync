import { userResolvers } from "./user.resolver";
import { companyResolvers } from "./company.resolver";
import { departmentResolvers } from "./department.resolver";
import { designationResolvers } from "./designation.resolver";
import { locationResolvers } from "./location.resolver";
import { teamResolvers } from "./team.resolver";
import { auditResolvers } from "./audit.resolver";
import { employeeResolvers } from "./employee.resolver";
import { emergencyContactResolvers } from "./emergency-contact.resolver";
import { bankAccountResolvers } from "./bank-account.resolver";
import { dashboardResolvers } from "./dashboard.resolver";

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
  },
};