import { attendanceTypeDefs } from "./attendance.schema";
import { commonTypeDefs } from "./common.schema";
import { dashboardTypeDefs } from "./dashboard.schema";
import { employeeTypeDefs } from "./employee.schema";
import { leaveTypeDefs } from "./leave.schema";
import { organizationTypeDefs } from "./organization.schema";

export const typeDefs = [
  commonTypeDefs,
  organizationTypeDefs,
  employeeTypeDefs,
  dashboardTypeDefs,
  attendanceTypeDefs,
  leaveTypeDefs,
];
