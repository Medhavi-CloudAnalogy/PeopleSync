import { describe, expect, it } from "vitest";
import { companyDate, deriveStatus, sumWorkMinutes } from "../../src/utils/attendance";
import { nextOccurrence } from "../../src/utils/dates";

const at = (s: string) => new Date(s);

describe("companyDate", () => {
  it("keeps late-evening IST on the same calendar day", () => {
    expect(companyDate(at("2026-10-07T18:00:00Z"), "Asia/Kolkata").toISOString()).toBe("2026-10-07T00:00:00.000Z");
  });
  it("rolls over to the next day once past midnight in the zone", () => {
    expect(companyDate(at("2026-10-07T19:00:00Z"), "Asia/Kolkata").toISOString()).toBe("2026-10-08T00:00:00.000Z");
  });
});

describe("sumWorkMinutes", () => {
  it("adds closed sessions and floors to whole minutes", () => {
    expect(
      sumWorkMinutes([
        { clockIn: at("2026-10-07T04:00:00Z"), clockOut: at("2026-10-07T08:00:30Z") },
        { clockIn: at("2026-10-07T09:00:00Z"), clockOut: at("2026-10-07T10:00:00Z") },
      ]),
    ).toBe(300);
  });
  it("ignores open sessions and inverted ranges", () => {
    expect(
      sumWorkMinutes([
        { clockIn: at("2026-10-07T04:00:00Z"), clockOut: null },
        { clockIn: at("2026-10-07T10:00:00Z"), clockOut: at("2026-10-07T09:00:00Z") },
      ]),
    ).toBe(0);
  });
});

describe("deriveStatus", () => {
  const shift = { fullDayMinutes: 480, halfDayMinutes: 240 };
  it("applies the thresholds", () => {
    expect(deriveStatus(480, shift, false)).toBe("PRESENT");
    expect(deriveStatus(300, shift, false)).toBe("HALF_DAY");
    expect(deriveStatus(10, shift, false)).toBe("ABSENT");
  });
  it("counts an open session as present", () => {
    expect(deriveStatus(0, shift, true)).toBe("PRESENT");
  });
});

describe("nextOccurrence", () => {
  const today = new Date(Date.UTC(2026, 9, 28));
  it("returns this year when still ahead, including today", () => {
    expect(nextOccurrence(11, 25, today).toISOString()).toBe("2026-12-25T00:00:00.000Z");
    expect(nextOccurrence(9, 28, today).toISOString()).toBe("2026-10-28T00:00:00.000Z");
  });
  it("wraps to next year once passed", () => {
    expect(nextOccurrence(0, 5, today).toISOString()).toBe("2027-01-05T00:00:00.000Z");
  });
  it("moves Feb 29 to Mar 1 in a non-leap year", () => {
    expect(nextOccurrence(1, 29, new Date(Date.UTC(2027, 0, 1))).toISOString()).toBe("2027-03-01T00:00:00.000Z");
  });
});
