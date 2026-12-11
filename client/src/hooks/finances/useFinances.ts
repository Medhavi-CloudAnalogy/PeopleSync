import { useQuery } from "@tanstack/react-query";
import { gqlRequest } from "@/lib/graphql-client";

export type PaymentMode = "BANK_TRANSFER" | "CHEQUE" | "CASH";
export type PayCycle = "MONTHLY" | "BIWEEKLY" | "WEEKLY";
export type TaxRegime = "NEW" | "OLD";
export type IdentityDocumentType = "PAN" | "AADHAAR";
export type IdentitySlot = "PAN" | "PHOTO_ID" | "ADDRESS_PROOF";

export interface PayrollCycleSummary {
  year: number;
  month: number;
  periodStart: string;
  periodEnd: string;
  workingDays: number;
  lossOfPayDays: number;
}

export interface PaymentInfo {
  mode: PaymentMode;
  bankName: string | null;
  accountNumber: string | null;
  ifsc: string | null;
  accountHolder: string | null;
  branch: string | null;
}

export interface StatutoryInfo {
  pf: { enabled: boolean; number: string | null; uan: string | null; joinedAt: string | null; accountName: string | null };
  esi: { eligible: boolean; number: string | null };
  lwf: { enabled: boolean };
}

export interface IdentityDocument {
  id: string;
  slot: IdentitySlot;
  type: IdentityDocumentType;
  maskedNumber: string;
  fullNumber: string | null;
  nameOnDocument: string;
  dateOfBirth: string | null;
  parentName: string | null;
  address: string | null;
  gender: "MALE" | "FEMALE" | "OTHER" | null;
  enrollmentNumber: string | null;
  fileCount: number;
  verified: boolean;
  verifiedAt: string | null;
}

export interface FinanceSummary {
  lastPayrollCycle: PayrollCycleSummary | null;
  payment: PaymentInfo;
  statutory: StatutoryInfo;
  identityDocuments: IdentityDocument[];
}

export interface SalaryRevision {
  id: string;
  effectiveFrom: string;
  isCurrent: boolean;
  annualAmount: number;
  components: { name: string; annualAmount: number }[];
}

export interface MySalary {
  payCycle: PayCycle;
  taxRegime: TaxRegime;
  currentAnnualCompensation: number | null;
  revisions: SalaryRevision[];
}

export interface PayslipLine {
  name: string;
  amount: number;
}

export interface Payslip {
  id: string;
  year: number;
  month: number;
  periodStart: string;
  periodEnd: string;
  totalWorkingDays: number;
  lossOfPayDays: number;
  payableDays: number;
  earnings: PayslipLine[];
  contributions: PayslipLine[];
  totalEarnings: number;
  totalContributions: number;
  netPay: number;
  details: {
    companyName: string | null;
    employeeCode: string | null;
    employeeName: string | null;
    dateJoined: string | null;
    department: string | null;
    designation: string | null;
    paymentMode: PaymentMode | null;
    bankName: string | null;
    ifsc: string | null;
    bankAccountMasked: string | null;
    uan: string | null;
    pfNumber: string | null;
    esiNumber: string | null;
    panMasked: string | null;
  };
  publishedAt: string;
}

const SUMMARY_QUERY = `query MyFinanceSummary {
  myFinanceSummary {
    lastPayrollCycle { year month periodStart periodEnd workingDays lossOfPayDays }
    payment { mode bankName accountNumber ifsc accountHolder branch }
    statutory {
      pf { enabled number uan joinedAt accountName }
      esi { eligible number }
      lwf { enabled }
    }
    identityDocuments {
      id slot type maskedNumber fullNumber nameOnDocument dateOfBirth parentName address gender
      enrollmentNumber fileCount verified verifiedAt
    }
  }
}`;

const SALARY_QUERY = `query MySalary {
  mySalary {
    payCycle taxRegime currentAnnualCompensation
    revisions { id effectiveFrom isCurrent annualAmount components { name annualAmount } }
  }
}`;

const PAYSLIPS_QUERY = `query MyPayslips($year: Int) {
  myPayslips(year: $year) {
    id year month periodStart periodEnd totalWorkingDays lossOfPayDays payableDays
    earnings { name amount } contributions { name amount }
    totalEarnings totalContributions netPay publishedAt
    details {
      companyName employeeCode employeeName dateJoined department designation paymentMode bankName ifsc
      bankAccountMasked uan pfNumber esiNumber panMasked
    }
  }
}`;

export function useMyFinanceSummary() {
  return useQuery({
    queryKey: ["finances", "summary"],
    queryFn: async () => (await gqlRequest<{ myFinanceSummary: FinanceSummary }>(SUMMARY_QUERY)).myFinanceSummary,
  });
}

export function useMySalary() {
  return useQuery({
    queryKey: ["finances", "salary"],
    queryFn: async () => (await gqlRequest<{ mySalary: MySalary }>(SALARY_QUERY)).mySalary,
  });
}

export function useMyPayslipYears() {
  return useQuery({
    queryKey: ["finances", "payslip-years"],
    queryFn: async () =>
      (await gqlRequest<{ myPayslipYears: number[] }>(`query MyPayslipYears { myPayslipYears }`)).myPayslipYears,
  });
}

// Pass undefined to wait: the page first learns which years exist, then asks for one.
export function useMyPayslips(year: number | undefined) {
  return useQuery({
    queryKey: ["finances", "payslips", year],
    enabled: year !== undefined,
    queryFn: async () => (await gqlRequest<{ myPayslips: Payslip[] }>(PAYSLIPS_QUERY, { year })).myPayslips,
  });
}
