import { z } from "zod";

const optionalText = (max: number) =>
  z.string().trim().max(max).transform((value) => value || null).nullable().optional();

export const jobDetailsSchema = z.object({
  airTicketPolicy: optionalText(150),
  attendanceNumber: optionalText(50),
  attendancePenalizationPolicy: optionalText(150),
  attendanceTimeTrackingPolicy: optionalText(150),
  band: optionalText(50),
  contractStatus: optionalText(50),
  expensePolicy: optionalText(150),
  grade: optionalText(50),
  hiringType: optionalText(50),
  holidayCalendar: optionalText(150),
  joiningEntity: optionalText(150),
  leavePlan: optionalText(150),
  loanPolicy: optionalText(150),
  noticePeriod: optionalText(50),
  overtime: optionalText(100),
  payBand: optionalText(50),
  payGrade: optionalText(50),
  payrollTimeSource: optionalText(100),
  secondaryJobTitle: optionalText(150),
  shift: optionalText(100),
  shiftAllowancePolicy: optionalText(150),
  shiftWeeklyOffRule: optionalText(150),
  timeType: optionalText(50),
  timesheetPolicy: optionalText(150),
  weeklyOffPolicy: optionalText(150),
  workerType: optionalText(50),
}).strict();
