import { describe, expect, it } from "vitest";
import { getAttendanceCalendarDates, shiftAttendanceMonth } from "./attendance-calendar";

describe("attendance calendar helpers", () => {
  it("builds a Monday-first six-week grid across month boundaries", () => {
    const dates = getAttendanceCalendarDates("2026-12");

    expect(dates).toHaveLength(42);
    expect(dates[0]).toBe("2026-11-30");
    expect(dates[1]).toBe("2026-12-01");
    expect(dates[41]).toBe("2027-01-10");
  });

  it("navigates months across year boundaries", () => {
    expect(shiftAttendanceMonth("2026-12", 1)).toBe("2027-01");
    expect(shiftAttendanceMonth("2027-01", -1)).toBe("2026-12");
  });
});
