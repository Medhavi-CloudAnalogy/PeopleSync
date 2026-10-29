import { describe, expect, it } from "vitest";
import type { LeaveRequest } from "@/hooks/leave/useLeave";
import {
  calculateDaysText,
  formatDateDisplay,
  formatDateTimeDisplay,
  getCalendarBadge,
  getRelativeLeaveStatus,
  isGenderEligible,
  monthlyLeaveCounts,
  normalizeName,
  otherLeaveTypeNames,
  parseLocalDate,
  weeklyLeaveCounts,
} from "@/lib/leave";

const request = (over: Partial<LeaveRequest>) =>
  ({ status: "APPROVED", fromDate: "2026-10-05", toDate: "2026-10-05", halfDay: null, ...over }) as LeaveRequest;

describe("normalizeName", () => {
  it("lowercases and strips non-alphanumerics", () => {
    expect(normalizeName("Casual Leave (CL)")).toBe("casualleavecl");
  });
});

describe("isGenderEligible", () => {
  it("allows everything when gender is unknown", () => {
    expect(isGenderEligible({ name: "Maternity Leave", applicableGender: null }, null)).toBe(true);
  });
  it("respects applicableGender", () => {
    expect(isGenderEligible({ name: "Special", applicableGender: "FEMALE" }, "MALE")).toBe(false);
    expect(isGenderEligible({ name: "Special", applicableGender: "FEMALE" }, "FEMALE")).toBe(true);
  });
  it("hides maternity from men and paternity from women by name", () => {
    expect(isGenderEligible({ name: "Maternity Leave", applicableGender: null }, "MALE")).toBe(false);
    expect(isGenderEligible({ name: "Paternity Leave", applicableGender: null }, "FEMALE")).toBe(false);
    expect(isGenderEligible({ name: "Paternity Leave", applicableGender: null }, "MALE")).toBe(true);
  });
});

describe("date formatting", () => {
  it("formatDateDisplay handles empty and invalid values", () => {
    expect(formatDateDisplay(null)).toBe("-");
    expect(formatDateDisplay("not a date")).toBe("not a date");
    expect(formatDateDisplay("2026-10-05T00:00:00.000Z")).toBe("05 Oct 2026");
  });
  it("formatDateTimeDisplay formats 12 hour time", () => {
    expect(formatDateTimeDisplay(undefined)).toBe("-");
    expect(formatDateTimeDisplay(new Date(2026, 9, 5, 15, 7).toISOString())).toBe("05 Oct 2026 03:07 pm");
    expect(formatDateTimeDisplay(new Date(2026, 9, 5, 0, 30).toISOString())).toBe("05 Oct 2026 12:30 am");
  });
  it("parseLocalDate ignores the time part", () => {
    const d = parseLocalDate("2026-10-05T23:59:00.000Z");
    expect([d.getFullYear(), d.getMonth(), d.getDate()]).toEqual([2026, 9, 5]);
  });
  it("getCalendarBadge returns month, day and weekday", () => {
    expect(getCalendarBadge("2026-10-05")).toEqual({ month: "OCT", day: "05", weekday: "MON" });
    expect(getCalendarBadge("2026-09-09").month).toBe("SEPT");
    expect(getCalendarBadge(null)).toEqual({ month: "OCT", day: "01", weekday: "MON" });
  });
});

describe("calculateDaysText", () => {
  it("counts inclusive days", () => {
    expect(calculateDaysText("2026-10-05", "2026-10-05")).toBe("1 day");
    expect(calculateDaysText("2026-10-05", "2026-10-09")).toBe("5 days");
  });
  it("returns 0 days for missing or reversed ranges", () => {
    expect(calculateDaysText("", "2026-10-05")).toBe("0 days");
    expect(calculateDaysText("2026-10-09", "2026-10-05")).toBe("0 days");
  });
});

describe("getRelativeLeaveStatus", () => {
  const iso = (offset: number) => {
    const d = new Date();
    d.setDate(d.getDate() + offset);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  };
  it("describes past, future and ongoing leave", () => {
    expect(getRelativeLeaveStatus(iso(-5), iso(-3))).toBe("Leave ended 3 days ago");
    expect(getRelativeLeaveStatus(iso(1), iso(2))).toBe("Leave starts in 1 day");
    expect(getRelativeLeaveStatus(iso(-1), iso(1))).toBe("Leave is currently ongoing");
    expect(getRelativeLeaveStatus(undefined)).toBe("");
  });
});

describe("leave counts", () => {
  it("weeklyLeaveCounts buckets Monday-first and counts half days", () => {
    const counts = weeklyLeaveCounts([
      request({ fromDate: "2026-10-05", toDate: "2026-10-07" }),
      request({ fromDate: "2026-10-05", toDate: "2026-10-05", halfDay: "FIRST_HALF" as LeaveRequest["halfDay"] }),
      request({ fromDate: "2026-10-11", toDate: "2026-10-11" }),
    ]);
    expect(counts).toEqual([1.5, 1, 1, 0, 0, 0, 1]);
  });
  it("ignores requests that are not approved", () => {
    expect(weeklyLeaveCounts([request({ status: "PENDING" })])).toEqual([0, 0, 0, 0, 0, 0, 0]);
  });
  it("monthlyLeaveCounts buckets by month", () => {
    const counts = monthlyLeaveCounts([request({ fromDate: "2026-10-30", toDate: "2026-11-02" })]);
    expect(counts[9]).toBe(2);
    expect(counts[10]).toBe(2);
  });
});

describe("otherLeaveTypeNames", () => {
  it("falls back to default names with gender specific extras", () => {
    expect(otherLeaveTypeNames([], [], "MALE")).toContain("Paternity Leave");
    expect(otherLeaveTypeNames([], [], "FEMALE")).toContain("Maternity Leave");
    expect(otherLeaveTypeNames([], [], null)).toBe("Bereavement Leave, Birthday Leave, Floater Leave");
  });
});
