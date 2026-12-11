import { describe, expect, it } from "vitest";
import {
  dateOnly,
  isValidIdentityNumber,
  maskAccountNumber,
  maskIdentityNumber,
  normalizeIdentityNumber,
  payPeriod,
  round2,
  sumAmounts,
} from "../../src/utils/finance";

describe("maskIdentityNumber", () => {
  it("shows only the last four of a PAN", () => expect(maskIdentityNumber("PAN", "671M")).toBe("XXXXXX671M"));
  it("shows only the last four of an Aadhaar", () => expect(maskIdentityNumber("AADHAAR", "9669")).toBe("XXXX-XXXX-9669"));
  it("masks a bank account", () => expect(maskAccountNumber("0001")).toBe("XXXXXXX0001"));
});

describe("normalizeIdentityNumber", () => {
  it("upper-cases a PAN and strips spaces", () => expect(normalizeIdentityNumber("PAN", " abcde 1234a ")).toBe("ABCDE1234A"));
  it("strips dashes and spaces from an Aadhaar", () => expect(normalizeIdentityNumber("AADHAAR", "2345-6789 0123")).toBe("234567890123"));
});

describe("isValidIdentityNumber", () => {
  it.each(["ABCDE1234F", "ZZZZZ0000Z"])("accepts PAN %s", (n) => expect(isValidIdentityNumber("PAN", n)).toBe(true));
  it.each(["ABCD1234F", "ABCDE12345", "abcde1234f", "ABCDE1234FG", ""])("rejects PAN %s", (n) =>
    expect(isValidIdentityNumber("PAN", n)).toBe(false));
  it("accepts a 12 digit Aadhaar", () => expect(isValidIdentityNumber("AADHAAR", "234567890123")).toBe(true));
  it.each(["123456789012", "023456789012", "23456789012", "2345678901234", "23456789012A"])("rejects Aadhaar %s", (n) =>
    expect(isValidIdentityNumber("AADHAAR", n)).toBe(false));
});

describe("payPeriod", () => {
  it("covers a 30 day month", () => expect(payPeriod(2026, 11)).toEqual({ start: "2026-11-01", end: "2026-11-30" }));
  it("covers a 31 day month", () => expect(payPeriod(2026, 12)).toEqual({ start: "2026-12-01", end: "2026-12-31" }));
  it("handles a leap February", () => expect(payPeriod(2028, 2).end).toBe("2028-02-29"));
  it("handles a non-leap February", () => expect(payPeriod(2026, 2).end).toBe("2026-02-28"));
  it("zero pads single digit months", () => expect(payPeriod(2026, 3).start).toBe("2026-03-01"));
});

describe("money helpers", () => {
  it("rounds to two decimals", () => expect(round2(1.005 + 1.005)).toBe(2.01));
  it("removes floating point noise from sums", () => expect(sumAmounts([{ amount: 0.1 }, { amount: 0.2 }])).toBe(0.3));
  it("sums nothing as zero", () => expect(sumAmounts([])).toBe(0));
  it("formats a date as YYYY-MM-DD", () => expect(dateOnly(new Date("2026-08-09T00:00:00.000Z"))).toBe("2026-08-09"));
});
