import { describe, expect, it } from "vitest";
import {
  accruedSoFar,
  availableDays,
  carryOver,
  countLeaveDays,
  daysUntil,
  leaveOverlaps,
  parseDate,
  weekdaysBetween,
} from "../../src/utils/leave";

const d = (s: string) => new Date(`${s}T00:00:00.000Z`);

describe("parseDate", () => {
  it("parses a valid date as UTC midnight", () => {
    expect(parseDate("2026-10-05").toISOString()).toBe("2026-10-05T00:00:00.000Z");
  });
  it("rejects bad formats and impossible dates", () => {
    expect(() => parseDate("05-10-2026")).toThrow("YYYY-MM-DD");
    expect(() => parseDate("2026-02-30")).toThrow("Invalid calendar date");
    expect(() => parseDate("2026-13-01")).toThrow("Invalid calendar date");
  });
});

describe("weekdaysBetween / countLeaveDays", () => {
  it("skips weekends", () => {
    // Fri 2026-10-09 to Tue 2026-10-13 -> Fri, Mon, Tue
    expect(weekdaysBetween(d("2026-10-09"), d("2026-10-13"))).toHaveLength(3);
  });
  it("counts a half day as 0.5 on weekdays and 0 on weekends", () => {
    expect(countLeaveDays(d("2026-10-05"), d("2026-10-05"), "FIRST_HALF")).toBe(0.5);
    expect(countLeaveDays(d("2026-10-10"), d("2026-10-10"), "FIRST_HALF")).toBe(0);
  });
  it("counts full-day ranges by working days", () => {
    expect(countLeaveDays(d("2026-10-05"), d("2026-10-09"))).toBe(5);
    expect(countLeaveDays(d("2026-10-10"), d("2026-10-11"))).toBe(0);
  });
});

describe("daysUntil", () => {
  it("is signed", () => {
    expect(daysUntil(d("2026-10-10"), d("2026-10-05"))).toBe(5);
    expect(daysUntil(d("2026-10-01"), d("2026-10-05"))).toBe(-4);
  });
});

describe("leaveOverlaps", () => {
  const full = (a: string, b: string) => ({ fromDate: d(a), toDate: d(b), halfDay: null });
  it("detects shared working days", () => {
    expect(leaveOverlaps(full("2026-10-05", "2026-10-07"), full("2026-10-07", "2026-10-09"))).toBe(true);
    expect(leaveOverlaps(full("2026-10-05", "2026-10-06"), full("2026-10-07", "2026-10-08"))).toBe(false);
  });
  it("ignores overlap that only falls on a weekend", () => {
    expect(leaveOverlaps(full("2026-10-09", "2026-10-11"), full("2026-10-10", "2026-10-12"))).toBe(false);
  });
  it("lets opposite halves of the same day coexist", () => {
    const first = { fromDate: d("2026-10-05"), toDate: d("2026-10-05"), halfDay: "FIRST_HALF" };
    const second = { ...first, halfDay: "SECOND_HALF" };
    expect(leaveOverlaps(first, second)).toBe(false);
    expect(leaveOverlaps(first, first)).toBe(true);
  });
});

describe("accruedSoFar / availableDays", () => {
  const today = d("2026-04-15");
  it("credits upfront leave in full", () => {
    expect(accruedSoFar(12, "UPFRONT", 2026, today)).toBe(12);
  });
  it("accrues monthly leave by month number", () => {
    expect(accruedSoFar(12, "MONTHLY", 2026, today)).toBe(4);
    expect(accruedSoFar(12, "MONTHLY", 2025, today)).toBe(12);
    expect(accruedSoFar(12, "MONTHLY", 2027, today)).toBe(0);
  });
  it("rounds to two decimals", () => {
    expect(accruedSoFar(10, "MONTHLY", 2026, today)).toBe(3.33);
  });
  it("subtracts used and pending and adds carry over", () => {
    expect(availableDays({ allocated: 12, carriedOver: 2, used: 3, pending: 1 }, "UPFRONT", 2026, today)).toBe(10);
  });
});

describe("carryOver", () => {
  it("caps at max and never goes negative", () => {
    expect(carryOver(8, 5)).toBe(5);
    expect(carryOver(3, 5)).toBe(3);
    expect(carryOver(8, null)).toBe(8);
    expect(carryOver(-2, null)).toBe(0);
  });
});
