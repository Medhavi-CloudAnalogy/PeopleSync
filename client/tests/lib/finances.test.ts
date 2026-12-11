import { describe, expect, it } from "vitest";
import {
  amountInWords,
  formatAmount,
  formatCycle,
  formatDate,
  formatINR,
  monthName,
  payslipToHtml,
} from "@/lib/finances";

describe("formatDate", () => {
  it("formats a date-only string without shifting the day", () => {
    expect(formatDate("2026-08-09")).toBe("09 Aug 2026");
    expect(formatDate("2026-01-01")).toBe("01 Jan 2026");
    expect(formatDate("2026-12-31")).toBe("31 Dec 2026");
  });
  it("accepts an ISO timestamp by reading only the date part", () => {
    expect(formatDate("2026-02-09T23:59:59.000Z")).toBe("09 Feb 2026");
  });
  it.each([null, undefined, "", "nonsense", "09/02/2026"])("returns an empty string for %s", (v) => {
    expect(formatDate(v)).toBe("");
  });
});

describe("formatCycle", () => {
  it("writes the month, year and pay period", () => {
    expect(formatCycle({ year: 2026, month: 11, periodStart: "2026-11-01", periodEnd: "2026-11-30" })).toBe(
      "Nov 2026 (01 Nov - 30 Nov)",
    );
  });
});

describe("monthName", () => {
  it("maps 1-12 to month names", () => {
    expect(monthName(1)).toBe("January");
    expect(monthName(12)).toBe("December");
  });
  it("is empty for an out of range month", () => {
    expect(monthName(0)).toBe("");
    expect(monthName(13)).toBe("");
  });
});

describe("money formatting", () => {
  it("uses Indian digit grouping", () => {
    expect(formatINR(350000)).toBe("INR 3,50,000");
    expect(formatINR(207456)).toBe("INR 2,07,456");
    expect(formatINR(12345678)).toBe("INR 1,23,45,678");
  });
  it("always shows two decimals for payslip amounts", () => {
    expect(formatAmount(14583)).toBe("14,583.00");
    expect(formatAmount(0.5)).toBe("0.50");
  });
});

describe("amountInWords", () => {
  it.each([
    [0, "Zero Rupees Only"],
    [1, "One Rupees Only"],
    [19, "Nineteen Rupees Only"],
    [20, "Twenty Rupees Only"],
    [21, "Twenty One Rupees Only"],
    [100, "One Hundred Rupees Only"],
    [101, "One Hundred One Rupees Only"],
    [1000, "One Thousand Rupees Only"],
    [24382, "Twenty Four Thousand Three Hundred Eighty Two Rupees Only"],
    [100000, "One Lakh Rupees Only"],
    [350000, "Three Lakh Fifty Thousand Rupees Only"],
    [10000000, "One Crore Rupees Only"],
    [12345678, "One Crore Twenty Three Lakh Forty Five Thousand Six Hundred Seventy Eight Rupees Only"],
  ])("writes %s", (n, words) => expect(amountInWords(n)).toBe(words));

  it("spells out paise", () => {
    expect(amountInWords(20125.5)).toBe("Twenty Thousand One Hundred Twenty Five Rupees and Fifty Paise Only");
    expect(amountInWords(0.25)).toBe("Twenty Five Paise Only");
  });

  it("is not thrown off by floating point error", () => {
    expect(amountInWords(0.1 + 0.2)).toBe("Thirty Paise Only");
  });
});

describe("payslipToHtml", () => {
  const slip = {
    year: 2026, month: 11,
    earnings: [{ name: "Basic", amount: 14583 }],
    contributions: [{ name: "PF Employee", amount: 1750 }],
    totalEarnings: 14583, totalContributions: 1750, netPay: 12833,
    details: { employeeName: "Alex Doe", employeeCode: "EMP-1", designation: "Developer", companyName: "Acme Ltd" },
  };

  it("includes the period, lines, totals and net pay in words", () => {
    const html = payslipToHtml(slip);
    expect(html).toContain("PAYSLIP NOVEMBER 2026");
    expect(html).toContain("Basic");
    expect(html).toContain("14,583.00");
    expect(html).toContain("12,833.00");
    expect(html).toContain("Twelve Thousand Eight Hundred Thirty Three Rupees Only");
    expect(html).toContain("Acme Ltd");
  });

  it("escapes markup in names so a payslip cannot inject HTML", () => {
    const html = payslipToHtml({
      ...slip,
      earnings: [{ name: "<img src=x onerror=alert(1)>", amount: 1 }],
      details: { ...slip.details, employeeName: "<script>x</script>" },
    });
    expect(html).not.toContain("<img");
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;");
  });

  it("omits the company line when there is none", () => {
    const html = payslipToHtml({ ...slip, details: { ...slip.details, companyName: null } });
    expect(html).not.toContain("null");
  });
});
