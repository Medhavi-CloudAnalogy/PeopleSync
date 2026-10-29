import { describe, expect, it } from "vitest";
import { clockLabel, lateLabel, periodRange, shiftDate, shiftTimeOfDay } from "@/lib/attendance-log";
import { companyDateTime, formatHMS, formatMinutes } from "@/lib/attendance";

describe("attendance-log", () => {
  it("clockLabel converts 24h to 12h", () => {
    expect(clockLabel("00:05")).toBe("12:05 AM");
    expect(clockLabel("09:30")).toBe("9:30 AM");
    expect(clockLabel("12:00")).toBe("12:00 PM");
    expect(clockLabel("18:45")).toBe("6:45 PM");
    expect(clockLabel("abc")).toBe("abc");
  });
  it("shiftDate moves across month and year ends", () => {
    expect(shiftDate("2026-10-31", 1)).toBe("2026-11-01");
    expect(shiftDate("2026-01-01", -1)).toBe("2025-12-31");
  });
  it("periodRange covers each period", () => {
    const today = "2026-10-28"; // Wednesday
    expect(periodRange("THIS_MONTH", today)).toEqual({ from: "2026-10-01", to: today });
    expect(periodRange("LAST_MONTH", today)).toEqual({ from: "2026-09-01", to: "2026-09-30" });
    expect(periodRange("LAST_WEEK", today)).toEqual({ from: "2026-10-19", to: "2026-10-25" });
    expect(periodRange("LAST_30_DAYS", today)).toEqual({ from: "2026-09-29", to: today });
  });
  it("periodRange handles January for LAST_MONTH", () => {
    expect(periodRange("LAST_MONTH", "2026-01-15")).toEqual({ from: "2025-12-01", to: "2025-12-31" });
  });
  it("lateLabel picks the right unit", () => {
    expect(lateLabel(45)).toBe("45s late");
    expect(lateLabel(125)).toBe("2:05 late");
    expect(lateLabel(3725)).toBe("1:02:05 late");
  });
  it("shiftTimeOfDay returns minutes since midnight", () => {
    expect(shiftTimeOfDay("09:30")).toBe(570);
  });
});

describe("attendance", () => {
  it("formatHMS pads and clamps negatives", () => {
    expect(formatHMS(3661)).toBe("01:01:01");
    expect(formatHMS(-5)).toBe("00:00:00");
  });
  it("formatMinutes prints hours and minutes", () => {
    expect(formatMinutes(465)).toBe("7h 45m");
    expect(formatMinutes(45)).toBe("45m");
    expect(formatMinutes(-3)).toBe("0m");
  });
  it("companyDateTime builds an offset timestamp", () => {
    expect(companyDateTime("2026-10-05", "09:30")).toBe("2026-10-05T09:30:00+05:30");
  });
});
