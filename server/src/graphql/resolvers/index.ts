import { userResolvers } from "./auth/user.resolver";
import { companyResolvers } from "./org/company.resolver";
import { departmentResolvers } from "./org/department.resolver";
import { designationResolvers } from "./org/designation.resolver";
import { locationResolvers } from "./org/location.resolver";
import { teamResolvers } from "./org/team.resolver";
import { auditResolvers } from "./system/audit.resolver";
import { employeeResolvers } from "./employee/employee.resolver";
import { directoryResolvers } from "./directory/directory.resolver";
import { emergencyContactResolvers } from "./employee/emergency-contact.resolver";
import { bankAccountResolvers } from "./employee/bank-account.resolver";
import { dashboardResolvers } from "./system/dashboard.resolver";
import {attendanceResolvers} from "./attendance/attendance.resolver";
import { shiftResolvers } from "./attendance/shift.resolver";
import { regularizationResolvers } from "./attendance/regularization.resolver";
import { leaveResolvers } from "./leave/leave.resolver";
import { projectResolvers } from "./projects/project.resolver";
import { timesheetResolvers } from "./timesheet/timesheet.resolver";
import { notificationResolvers } from "./system/notification.resolver";
import { performanceGoalResolvers } from "./performance/goals.resolver";
import { performanceFeedbackResolvers } from "./performance/feedback.resolver";
import { organizationManagementResolvers } from "./org/organization-management.resolver";
import { financeResolvers } from "./finance/finance.resolver";
import { profileResolvers } from "./profile/profile.resolver";
import { identityPayrollResolvers } from "./profile/identity-payroll.resolver";
import { documentsResolvers } from "./documents/documents.resolver";
export const resolvers = {
  User: userResolvers.User,
  GoalHistory: performanceGoalResolvers.GoalHistory,
  GoalKeyResult: performanceGoalResolvers.GoalKeyResult,
  PerformanceGoal: performanceGoalResolvers.PerformanceGoal,
  EmployeeProfile: userResolvers.EmployeeProfile,
  DirectoryEmployee: directoryResolvers.DirectoryEmployee,
  Employee: {
    ...employeeResolvers.Employee,
    ...emergencyContactResolvers.Employee,
    ...bankAccountResolvers.Employee,
    ...profileResolvers.Employee,
    ...identityPayrollResolvers.Employee,
  },
  BankAccount: bankAccountResolvers.BankAccount,
  Department: organizationManagementResolvers.Department!,
  Designation: organizationManagementResolvers.Designation!,
  Location: organizationManagementResolvers.Location!,
  Team: organizationManagementResolvers.Team!,
  CostCentre: organizationManagementResolvers.CostCentre!,
  BusinessUnit: organizationManagementResolvers.BusinessUnit!,
  Query: {
    ...userResolvers.Query,
    ...companyResolvers.Query,
    ...departmentResolvers.Query,
    ...designationResolvers.Query,
    ...locationResolvers.Query,
    ...teamResolvers.Query,
    ...auditResolvers.Query,
    ...employeeResolvers.Query,
    ...directoryResolvers.Query,
    ...dashboardResolvers.Query,
    ...attendanceResolvers.Query,
    ...shiftResolvers.Query,
    ...regularizationResolvers.Query,
    ...leaveResolvers.Query,
    ...projectResolvers.Query,
    ...timesheetResolvers.Query,
    ...notificationResolvers.Query,
    ...performanceGoalResolvers.Query,
    ...performanceFeedbackResolvers.Query,
    ...financeResolvers.Query,
    ...organizationManagementResolvers.Query,
    ...profileResolvers.Query,
    ...documentsResolvers.Query,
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
    ...shiftResolvers.Mutation,
    ...regularizationResolvers.Mutation,
    ...leaveResolvers.Mutation,
    ...projectResolvers.Mutation,
    ...timesheetResolvers.Mutation,
    ...notificationResolvers.Mutation,
    ...performanceGoalResolvers.Mutation,
    ...performanceFeedbackResolvers.Mutation,
    ...financeResolvers.Mutation,
    ...organizationManagementResolvers.Mutation,
    ...profileResolvers.Mutation,
    ...identityPayrollResolvers.Mutation,
    ...documentsResolvers.Mutation,
  },
};
