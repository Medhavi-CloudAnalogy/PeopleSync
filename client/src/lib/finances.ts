// Formatting helpers for the My Finances pages. All data comes from hooks/finances/useFinances.

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const MONTH_SHORT = MONTH_NAMES.map((m) => m.slice(0, 3));

export const monthName = (month: number) => MONTH_NAMES[month - 1] ?? "";

// "2026-08-09" -> "09 Aug 2026". Parsed by hand so the time zone can never shift the day.
export function formatDate(value: string | null | undefined): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value ?? "");
  if (!match) return "";
  return `${match[3]} ${MONTH_SHORT[Number(match[2]) - 1]} ${match[1]}`;
}

const dayMonth = (value: string) => formatDate(value).slice(0, 6);

// "Nov 2026 (01 Nov - 30 Nov)"
export function formatCycle(c: { year: number; month: number; periodStart: string; periodEnd: string }): string {
  return `${MONTH_SHORT[c.month - 1]} ${c.year} (${dayMonth(c.periodStart)} - ${dayMonth(c.periodEnd)})`;
}

export const formatINR = (n: number) => `INR ${n.toLocaleString("en-IN")}`;

export const formatAmount = (n: number) =>
  n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const PAYMENT_MODE_LABEL = { BANK_TRANSFER: "Bank Transfer", CHEQUE: "Cheque", CASH: "Cash" } as const;
export const PAY_CYCLE_LABEL = { MONTHLY: "Monthly", BIWEEKLY: "Bi-weekly", WEEKLY: "Weekly" } as const;
export const GENDER_LABEL = { MALE: "Male", FEMALE: "Female", OTHER: "Other" } as const;
export const DOCUMENT_LABEL = { PAN: "PAN Card", AADHAAR: "Aadhaar Card" } as const;
export const SLOT_HEADING = { PAN: null, PHOTO_ID: "Photo ID", ADDRESS_PROOF: "Address Proof" } as const;

const ONES = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

function belowThousand(n: number): string {
  const parts: string[] = [];
  if (n >= 100) {
    parts.push(`${ONES[Math.floor(n / 100)]} Hundred`);
    n %= 100;
  }
  if (n >= 20) {
    parts.push(TENS[Math.floor(n / 10)] + (n % 10 ? ` ${ONES[n % 10]}` : ""));
  } else if (n > 0) {
    parts.push(ONES[n]);
  }
  return parts.join(" ");
}

// Indian numbering (crore, lakh, thousand); paise are written out when present.
export function amountInWords(amount: number): string {
  const cents = Math.round(amount * 100);
  let rupees = Math.floor(cents / 100);
  const paise = cents % 100;

  const parts: string[] = [];
  for (const [value, label] of [[10000000, "Crore"], [100000, "Lakh"], [1000, "Thousand"]] as const) {
    if (rupees >= value) {
      parts.push(`${belowThousand(Math.floor(rupees / value))} ${label}`);
      rupees %= value;
    }
  }
  if (rupees > 0) parts.push(belowThousand(rupees));

  const rupeeWords = parts.length ? `${parts.join(" ")} Rupees` : "";
  const paiseWords = paise ? `${belowThousand(paise)} Paise` : "";
  if (!rupeeWords && !paiseWords) return "Zero Rupees Only";
  return `${[rupeeWords, paiseWords].filter(Boolean).join(" and ")} Only`;
}

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// A self-contained HTML copy of a payslip for download.
export function payslipToHtml(p: {
  year: number;
  month: number;
  earnings: { name: string; amount: number }[];
  contributions: { name: string; amount: number }[];
  totalEarnings: number;
  totalContributions: number;
  netPay: number;
  details: { employeeName: string | null; employeeCode: string | null; designation: string | null; companyName: string | null };
}): string {
  const rows = (lines: { name: string; amount: number }[]) =>
    lines.map((l) => `<tr><td>${escapeHtml(l.name)}</td><td align="right">${formatAmount(l.amount)}</td></tr>`).join("");
  const who = [p.details.employeeName, p.details.employeeCode, p.details.designation].filter(Boolean).map((v) => escapeHtml(v!)).join(" &middot; ");
  return `<!doctype html><html><head><meta charset="utf-8"><title>Payslip ${monthName(p.month)} ${p.year}</title>
<style>body{font-family:Arial,sans-serif;max-width:640px;margin:24px auto;font-size:13px}td{padding:4px 8px}table{width:100%;border-collapse:collapse}h2,h3{margin:12px 0 4px}</style></head><body>
<h2>PAYSLIP ${monthName(p.month).toUpperCase()} ${p.year}</h2>${p.details.companyName ? `<p>${escapeHtml(p.details.companyName)}</p>` : ""}<p><strong>${who}</strong></p>
<h3>Earnings</h3><table>${rows(p.earnings)}<tr><td><strong>Total Earnings (A)</strong></td><td align="right"><strong>${formatAmount(p.totalEarnings)}</strong></td></tr></table>
<h3>Contributions</h3><table>${rows(p.contributions)}<tr><td><strong>Total Contributions (B)</strong></td><td align="right"><strong>${formatAmount(p.totalContributions)}</strong></td></tr></table>
<h3>Net Salary Payable (A - B): ${formatAmount(p.netPay)}</h3><p>${amountInWords(p.netPay)}</p>
<p><em>This is computer generated statement, does not require signature.</em></p></body></html>`;
}
