// Pure helpers for My Finances: masking, pay periods and rounding. No database access here.

export type IdentityType = "PAN" | "AADHAAR";

export const DEFAULT_TZ = "Asia/Kolkata";

// Keeps only the last four characters visible: XXXXXX671M for PAN, XXXX-XXXX-9669 for Aadhaar.
export function maskIdentityNumber(type: IdentityType, last4: string): string {
  return type === "PAN" ? `XXXXXX${last4}` : `XXXX-XXXX-${last4}`;
}

export const maskAccountNumber = (last4: string) => `XXXXXXX${last4}`;

// Strips separators users type (spaces, dashes) and upper-cases, so equal numbers compare equal.
export function normalizeIdentityNumber(type: IdentityType, raw: string): string {
  const cleaned = raw.replace(/[\s-]/g, "");
  return type === "PAN" ? cleaned.toUpperCase() : cleaned;
}

const IDENTITY_FORMAT: Record<IdentityType, RegExp> = {
  PAN: /^[A-Z]{5}\d{4}[A-Z]$/,
  AADHAAR: /^[2-9]\d{11}$/, // Aadhaar numbers never start with 0 or 1
};

export const isValidIdentityNumber = (type: IdentityType, normalized: string) =>
  IDENTITY_FORMAT[type].test(normalized);

export const dateOnly = (d: Date) => d.toISOString().slice(0, 10);

// First and last day of a calendar month (month is 1-12), as YYYY-MM-DD.
export function payPeriod(year: number, month: number): { start: string; end: string } {
  const pad = (n: number) => String(n).padStart(2, "0");
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return { start: `${year}-${pad(month)}-01`, end: `${year}-${pad(month)}-${pad(lastDay)}` };
}

// Money is stored with 2 decimals; round sums so 0.1 + 0.2 never shows as 0.30000000000000004.
export const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

export const sumAmounts = (rows: { amount: number }[]) => round2(rows.reduce((t, r) => t + r.amount, 0));

export const SLOT_ORDER = ["PAN", "PHOTO_ID", "ADDRESS_PROOF"] as const;
