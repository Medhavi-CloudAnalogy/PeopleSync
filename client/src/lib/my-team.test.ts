import { describe, expect, it } from "vitest";
import type { MyTeamSummary } from "@/hooks/directory/useMyTeam";
import {
  createMyTeamLookups,
  getMonthDates,
  getTeamCalendarMark,
  getTodayAttendanceCounts,
  getTodayLeaveMemberIds,
  getTodayNotInMembers,
  getTodayExpectedMembers,
  shiftMonth,
} from "./my-team";

function member(id: string): MyTeamSummary["members"][number] {
  return {
    id,
    employeeCode: id.toUpperCase(),
    firstName: id,
    lastName: "Person",
    fullName: `${id} Person`,
    workEmail: `${id}@example.com`,
    phone: null,
    designation: "Developer",
    department: "Engineering",
    team: "Platform",
    businessUnit: null,
    costCentre: null,
    location: "Noida",
    employmentType: "FULL_TIME",
    status: "ACTIVE",
    joinedAt: "2024-01-01",
    reportsCount: 0,
    manager: null,
    secondaryManager: null,
  };
}

const summary = {
  viewerId: "ontime",
  today: "2026-12-18",
  month: "2026-12",
  teamName: "Platform",
  departmentName: "Engineering",
  members: [member("ontime"), member("remote"), member("leave"), member("out")],
  attendance: [
    { employeeId: "ontime", date: "2026-12-18", status: "PRESENT", onTime: true, remoteClockIn: false, clockedIn: true },
    { employeeId: "remote", date: "2026-12-18", status: "PRESENT", onTime: false, remoteClockIn: true, clockedIn: true },
    { employeeId: "leave", date: "2026-12-18", status: "ON_LEAVE", onTime: null, remoteClockIn: false, clockedIn: false },
  ],
  approvedLeaves: [
    { employeeId: "leave", fromDate: "2026-12-18", toDate: "2026-12-18", leaveType: "Annual leave", isPaid: true },
  ],
  holidays: [],
} satisfies MyTeamSummary;

describe("My Team calendar helpers", () => {
  it("navigates months and creates leap-year dates", () => {
    expect(shiftMonth("2026-12", 1)).toBe("2027-01");
    expect(shiftMonth("2027-01", -1)).toBe("2026-12");
    expect(getMonthDates("2028-02")).toHaveLength(29);
  });

  it("summarizes attendance without counting leave as not-in", () => {
    const lookups = createMyTeamLookups(summary);
    expect([...getTodayLeaveMemberIds(summary)]).toEqual(["leave"]);
    expect(getTodayExpectedMembers(summary).map((person) => person.id)).toEqual(["ontime", "remote", "out"]);
    expect(getTodayNotInMembers(summary).map((person) => person.id)).toEqual(["out"]);
    expect(getTodayAttendanceCounts(summary, lookups)).toEqual({ onTime: 1, late: 1, remote: 1 });
  });

  it("marks approved leave and remote attendance on the calendar", () => {
    const lookups = createMyTeamLookups(summary);
    expect(getTeamCalendarMark(summary, "leave", "2026-12-18", 5, lookups)).toBe("PAID_LEAVE");
    expect(getTeamCalendarMark(summary, "remote", "2026-12-18", 5, lookups)).toBe("WORK_FROM_HOME");
    expect(getTeamCalendarMark(summary, "out", "2026-12-19", 6, lookups)).toBe("WEEKLY_OFF");
  });
});
