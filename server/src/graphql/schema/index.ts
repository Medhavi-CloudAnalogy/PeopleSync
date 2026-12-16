import { attendanceTypeDefs } from "./attendance.schema";
import { commonTypeDefs } from "./common.schema";
import { dashboardTypeDefs } from "./dashboard.schema";
import { directoryTypeDefs } from "./directory.schema";
import { employeeTypeDefs } from "./employee.schema";
import { leaveTypeDefs } from "./leave.schema";
import { organizationTypeDefs } from "./organization.schema";
import { projectTypeDefs } from "./projects.schema";
import { timesheetTypeDefs } from "./timesheet.schema";
import { notificationTypeDefs } from "./notifications.schema";
import { performanceTypeDefs } from "./performance.schema";
import { financeTypeDefs } from "./finance.schema";
import { profileTypeDefs } from "./profile.schema";
import { documentsTypeDefs } from "./documents.schema";

export const typeDefs = [
  commonTypeDefs,
  organizationTypeDefs,
  employeeTypeDefs,
  directoryTypeDefs,
  dashboardTypeDefs,
  attendanceTypeDefs,
  leaveTypeDefs,
  projectTypeDefs,
  timesheetTypeDefs,
  notificationTypeDefs,
  performanceTypeDefs,
  financeTypeDefs,
  profileTypeDefs,
  documentsTypeDefs,
];
