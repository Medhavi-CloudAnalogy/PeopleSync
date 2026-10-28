import { describe, expect, it } from "vitest";
import {
  arrival,
  isWeeklyOff,
  sessionMetrics,
  statsRange,
  zonedToUtc,
} from "../../src/utils/attendanceMetrics";

const at = (iso: string) => new Date(iso);
const session = (clockIn: string, clockOut: string | null) => ({
  clockIn: at(clockIn),
  clockOut: clockOut ? at(clockOut) : null,
});

describe("isWeeklyOff", () => {
  it("treats Saturday and Sunday as off days", () => {
    expect(isWeeklyOff(at("2026-10-24T00:00:00Z"))).toBe(true); // Sat
    expect(isWeeklyOff(at("2026-10-25T00:00:00Z"))).toBe(true); // Sun
  });

  it("treats Monday to Friday as working days", () => {
    for (const d of [26, 27, 28, 29, 30]) {
      expect(isWeeklyOff(at(`2026-10-${d}T00:00:00Z`))).toBe(false);
    }
  });
});

describe("sessionMetrics", () => {
  const now = at("2026-10-28T12:00:00Z");

  it("returns zeros when there are no sessions", () => {
    expect(sessionMetrics([], now)).toEqual({ grossMinutes: 0, effectiveMinutes: 0, breakMinutes: 0 });
  });

  it("has no break for a single closed session", () => {
    const result = sessionMetrics([session("2026-10-28T09:00:00Z", "2026-10-28T17:30:00Z")], now);
    expect(result).toEqual({ grossMinutes: 510, effectiveMinutes: 510, breakMinutes: 0 });
  });

  it("counts the gap between sessions as break time", () => {
    const result = sessionMetrics(
      [
        session("2026-10-28T09:00:00Z", "2026-10-28T12:00:00Z"),
        session("2026-10-28T13:00:00Z", "2026-10-28T18:00:00Z"),
      ],
      now,
    );
    expect(result).toEqual({ grossMinutes: 540, effectiveMinutes: 480, breakMinutes: 60 });
  });

  it("measures an open session up to `now`", () => {
    const result = sessionMetrics([session("2026-10-28T10:00:00Z", null)], now);
    expect(result).toEqual({ grossMinutes: 120, effectiveMinutes: 120, breakMinutes: 0 });
  });

  it("floors partial minutes", () => {
    const result = sessionMetrics([session("2026-10-28T09:00:00Z", "2026-10-28T09:10:59Z")], now);
    expect(result.effectiveMinutes).toBe(10);
    expect(result.grossMinutes).toBe(10);
  });

  it("never reports negative values for a clock-out before clock-in", () => {
    const result = sessionMetrics([session("2026-10-28T10:00:00Z", "2026-10-28T09:00:00Z")], now);
    expect(result.effectiveMinutes).toBe(0);
    expect(result.breakMinutes).toBeGreaterThanOrEqual(0);
    expect(result.grossMinutes).toBeGreaterThanOrEqual(0);
  });

  it("does not depend on session order", () => {
    const a = session("2026-10-28T09:00:00Z", "2026-10-28T12:00:00Z");
    const b = session("2026-10-28T13:00:00Z", "2026-10-28T18:00:00Z");
    expect(sessionMetrics([b, a], now)).toEqual(sessionMetrics([a, b], now));
  });
});

describe("zonedToUtc", () => {
  const day = at("2026-10-28T00:00:00Z");

  it("converts a fixed-offset zone (IST, +05:30)", () => {
    expect(zonedToUtc(day, "09:30", "Asia/Kolkata").toISOString()).toBe("2026-10-28T04:00:00.000Z");
  });

  it("is the identity in UTC", () => {
    expect(zonedToUtc(day, "09:00", "UTC").toISOString()).toBe("2026-10-28T09:00:00.000Z");
  });

  it("respects daylight saving time", () => {
    const summer = at("2026-07-01T00:00:00Z");
    const winter = at("2026-12-01T00:00:00Z");
    expect(zonedToUtc(summer, "09:00", "America/New_York").toISOString()).toBe("2026-07-01T13:00:00.000Z");
    expect(zonedToUtc(winter, "09:00", "America/New_York").toISOString()).toBe("2026-12-01T14:00:00.000Z");
  });

  it("can land on the previous UTC day for zones ahead of UTC", () => {
    expect(zonedToUtc(day, "02:00", "Asia/Kolkata").toISOString()).toBe("2026-10-27T20:30:00.000Z");
  });
});

describe("arrival", () => {
  const date = at("2026-10-28T00:00:00Z");
  const shift = { startTime: "09:30", graceMinutes: 15 };
  const tz = "Asia/Kolkata"; // shift starts 04:00Z

  it("is null without a shift", () => {
    expect(arrival(date, [session("2026-10-28T04:00:00Z", null)], null, tz)).toBeNull();
  });

  it("is null without sessions", () => {
    expect(arrival(date, [], shift, tz)).toBeNull();
  });

  it("is on time when clocking in before the shift starts", () => {
    expect(arrival(date, [session("2026-10-28T03:30:00Z", null)], shift, tz)).toEqual({ onTime: true, lateSeconds: 0 });
  });

  it("is on time exactly at the end of the grace period", () => {
    expect(arrival(date, [session("2026-10-28T04:15:00Z", null)], shift, tz)).toEqual({ onTime: true, lateSeconds: 0 });
  });

  it("is late one second after grace and reports lateness from shift start", () => {
    expect(arrival(date, [session("2026-10-28T04:15:01Z", null)], shift, tz)).toEqual({
      onTime: false,
      lateSeconds: 15 * 60 + 1,
    });
  });

  it("judges only the earliest clock-in of the day", () => {
    const sessions = [session("2026-10-28T08:00:00Z", null), session("2026-10-28T04:00:00Z", "2026-10-28T07:00:00Z")];
    expect(arrival(date, sessions, shift, tz)?.onTime).toBe(true);
  });
});

describe("statsRange", () => {
  const wednesday = at("2026-10-28T00:00:00Z");

  it("THIS_MONTH runs from the 1st to today", () => {
    const r = statsRange("THIS_MONTH", wednesday);
    expect(r.from.toISOString()).toBe("2026-10-01T00:00:00.000Z");
    expect(r.to).toEqual(wednesday);
  });

  it("LAST_MONTH covers the whole previous month", () => {
    const r = statsRange("LAST_MONTH", wednesday);
    expect(r.from.toISOString()).toBe("2026-09-01T00:00:00.000Z");
    expect(r.to.toISOString()).toBe("2026-09-30T00:00:00.000Z");
  });

  it("LAST_MONTH in January rolls back to December of the previous year", () => {
    const r = statsRange("LAST_MONTH", at("2026-01-15T00:00:00Z"));
    expect(r.from.toISOString()).toBe("2025-12-01T00:00:00.000Z");
    expect(r.to.toISOString()).toBe("2025-12-31T00:00:00.000Z");
  });

  it("LAST_MONTH handles a leap-year February", () => {
    const r = statsRange("LAST_MONTH", at("2028-03-10T00:00:00Z"));
    expect(r.to.toISOString()).toBe("2028-02-29T00:00:00.000Z");
  });

  it("LAST_30_DAYS is an inclusive 30-day window ending today", () => {
    const r = statsRange("LAST_30_DAYS", wednesday);
    expect(r.from.toISOString()).toBe("2026-09-29T00:00:00.000Z");
    expect(r.to).toEqual(wednesday);
  });

  it("LAST_WEEK is the previous Monday to Sunday", () => {
    const r = statsRange("LAST_WEEK", wednesday);
    expect(r.from.toISOString()).toBe("2026-10-19T00:00:00.000Z");
    expect(r.to.toISOString()).toBe("2026-10-25T00:00:00.000Z");
  });

  it("LAST_WEEK on a Monday is still the week before", () => {
    const r = statsRange("LAST_WEEK", at("2026-10-26T00:00:00Z"));
    expect(r.from.toISOString()).toBe("2026-10-19T00:00:00.000Z");
    expect(r.to.toISOString()).toBe("2026-10-25T00:00:00.000Z");
  });

  it("LAST_WEEK on a Sunday belongs to the week that just ended on that day", () => {
    const r = statsRange("LAST_WEEK", at("2026-11-01T00:00:00Z"));
    expect(r.from.toISOString()).toBe("2026-10-19T00:00:00.000Z");
    expect(r.to.toISOString()).toBe("2026-10-25T00:00:00.000Z");
  });
});
