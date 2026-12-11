import type { FinanceSummary, MySalary, Payslip } from "@/hooks/finances/useFinances";

export const summaryFixture: FinanceSummary = {
  lastPayrollCycle: {
    year: 2026,
    month: 11,
    periodStart: "2026-11-01",
    periodEnd: "2026-11-30",
    workingDays: 30,
    lossOfPayDays: 1.5,
  },
  payment: {
    mode: "BANK_TRANSFER",
    bankName: "Demo Bank",
    accountNumber: "123456789012",
    ifsc: "ABCD0123456",
    accountHolder: "Alex Doe",
    branch: "Noida",
  },
  statutory: {
    pf: { enabled: true, number: "PF-NUMBER-1", uan: "100000000001", joinedAt: "2026-02-09", accountName: "Alex Doe" },
    esi: { eligible: true, number: "ESI-1" },
    lwf: { enabled: false },
  },
  identityDocuments: [
    {
      id: "pan", slot: "PAN", type: "PAN", maskedNumber: "XXXXXX234F", fullNumber: "ABCDE1234F",
      nameOnDocument: "ALEX DOE", dateOfBirth: "2000-01-17", parentName: "RAY DOE", address: null, gender: null,
      enrollmentNumber: null, fileCount: 1, verified: true, verifiedAt: "2026-02-10T00:00:00.000Z",
    },
    {
      id: "photo", slot: "PHOTO_ID", type: "AADHAAR", maskedNumber: "XXXX-XXXX-9669", fullNumber: "234567899669",
      nameOnDocument: "Alex Doe", dateOfBirth: "2000-01-17", parentName: null, address: "908, Urban Park", gender: "MALE",
      enrollmentNumber: null, fileCount: 0, verified: false, verifiedAt: null,
    },
  ],
};

export const salaryFixture: MySalary = {
  payCycle: "MONTHLY",
  taxRegime: "NEW",
  currentAnnualCompensation: 350000,
  revisions: [
    {
      id: "r2", effectiveFrom: "2026-08-09", isCurrent: true, annualAmount: 350000,
      components: [
        { name: "Basic", annualAmount: 175000 },
        { name: "HRA", annualAmount: 87500 },
        { name: "Special Allowance", annualAmount: 87500 },
      ],
    },
    {
      id: "r1", effectiveFrom: "2026-02-09", isCurrent: false, annualAmount: 207456,
      components: [{ name: "Basic", annualAmount: 207456 }],
    },
  ],
};

export const payslipFixture = (month: number, over: Partial<Payslip> = {}): Payslip => ({
  id: `p${month}`,
  year: 2026,
  month,
  periodStart: `2026-${String(month).padStart(2, "0")}-01`,
  periodEnd: `2026-${String(month).padStart(2, "0")}-28`,
  totalWorkingDays: 30,
  lossOfPayDays: 0,
  payableDays: 30,
  earnings: [{ name: "Basic", amount: 14583 }, { name: "HRA", amount: 7292 }],
  contributions: [{ name: "PF Employee", amount: 1750 }],
  totalEarnings: 21875,
  totalContributions: 1750,
  netPay: 20125,
  details: {
    companyName: "Acme Ltd", employeeCode: "EMP-1", employeeName: "Alex Doe", dateJoined: "2026-02-09",
    department: "Delivery Team", designation: "Developer - I", paymentMode: "BANK_TRANSFER", bankName: "Demo Bank",
    ifsc: "ABCD0123456", bankAccountMasked: "XXXXXXX9012", uan: "100000000001", pfNumber: "PF-NUMBER-1",
    esiNumber: "ESI-1", panMasked: "XXXXXX234F",
  },
  publishedAt: "2026-12-01T00:00:00.000Z",
  ...over,
});
