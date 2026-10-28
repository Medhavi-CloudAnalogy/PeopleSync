import { afterEach, describe, expect, it, vi } from "vitest";
import { companyDateTime, companyToday, formatHMS, formatMinutes, formatTime } from "@/lib/attendance";

afterEach(() => vi.useRealTimers());

describe("formatHMS", () => {
  it.each([
    [0, "00:00:00"],
    [59, "00:00:59"],
    [3661, "01:01:01"],
    [36000, "10:00:00"],
    [-5, "00:00:00"],
    [61.9, "00:01:01"],
  ])("%s seconds -> %s", (s, out) => expect(formatHMS(s)).toBe(out));
});

describe("formatMinutes", () => {
  it.each([
    [0, "0m"],
    [45, "45m"],
    [60, "1h 0m"],
    [465, "7h 45m"],
    [-10, "0m"],
    [59.6, "1h 0m"],
  ])("%s -> %s", (m, out) => expect(formatMinutes(m)).toBe(out));
});

describe("company time zone helpers", () => {
  it("builds an instant in the company offset", () => {
    expect(companyDateTime("2026-10-05", "09:30")).toBe("2026-10-05T09:30:00+05:30");
    expect(companyDateTime("2026-10-05", "09:30", "+00:00")).toBe("2026-10-05T09:30:00+00:00");
  });

  it("formats a stored instant in the company zone, not the browser's", () => {
    expect(formatTime("2026-10-05T04:00:00Z")).toMatch(/09:30\s?am/i);
    expect(formatTime("2026-10-05T04:00:00Z", "UTC")).toMatch(/04:00\s?am/i);
  });

  it("uses the company date, which can differ from UTC", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-10-05T20:00:00Z")); // already 6 Oct in Kolkata
    expect(companyToday()).toBe("2026-10-06");
    expect(companyToday("UTC")).toBe("2026-10-05");
  });
});
