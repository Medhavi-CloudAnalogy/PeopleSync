import { describe, expect, it } from "vitest";
import { addDays, displayDate, formatMinutes, mondayOf, parseDuration, weekDates } from "@/lib/timesheet";

describe("mondayOf", () => {
  it("returns the same day for a Monday", () => {
    expect(mondayOf("2026-10-05")).toBe("2026-10-05");
  });
  it("rolls Sunday back to the previous Monday", () => {
    expect(mondayOf("2026-10-11")).toBe("2026-10-05");
  });
  it("handles mid-week and month boundaries", () => {
    expect(mondayOf("2026-10-08")).toBe("2026-10-05");
    expect(mondayOf("2026-11-01")).toBe("2026-10-26");
  });
});

describe("addDays / weekDates", () => {
  it("adds and subtracts across months and years", () => {
    expect(addDays("2026-10-30", 3)).toBe("2026-11-02");
    expect(addDays("2026-01-01", -1)).toBe("2025-12-31");
  });
  it("lists seven consecutive days from Monday", () => {
    const days = weekDates("2026-10-05");
    expect(days).toHaveLength(7);
    expect(days[0]).toBe("2026-10-05");
    expect(days[6]).toBe("2026-10-11");
  });
});

describe("formatMinutes", () => {
  it("formats minutes as H:MM", () => {
    expect(formatMinutes(0)).toBe("0:00");
    expect(formatMinutes(480)).toBe("8:00");
    expect(formatMinutes(95)).toBe("1:35");
  });
});

describe("parseDuration", () => {
  it("treats empty input as zero", () => {
    expect(parseDuration("  ")).toBe(0);
  });
  it("parses whole hours, decimals and H:MM", () => {
    expect(parseDuration("8")).toBe(480);
    expect(parseDuration("8.5")).toBe(510);
    expect(parseDuration("8:30")).toBe(510);
  });
  it("rejects invalid input", () => {
    expect(parseDuration("abc")).toBeNull();
    expect(parseDuration("8:75")).toBeNull();
    expect(parseDuration("123")).toBeNull();
  });
});

describe("displayDate", () => {
  it("formats without shifting the day", () => {
    expect(displayDate("2026-10-05")).toBe("Oct 05");
  });
});
