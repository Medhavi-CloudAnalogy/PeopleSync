import { redirect } from "next/navigation";

export default function TimesheetIndexPage() {
  redirect("/me/timesheet/all-timesheets?fromTimesheet=false");
}
