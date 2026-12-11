import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { gqlRequest } from "@/lib/graphql-client";
import type {
  IdentityDocument,
  IdentityDocumentType,
  IdentitySlot,
  PayCycle,
  Payslip,
  PaymentMode,
  SalaryRevision,
  TaxRegime,
} from "./useFinances";

export interface PayrollProfile {
  id: string;
  employeeId: string;
  paymentMode: PaymentMode;
  bankBranch: string | null;
  payCycle: PayCycle;
  taxRegime: TaxRegime;
  pfEnabled: boolean;
  pfNumber: string | null;
  uan: string | null;
  pfJoinedAt: string | null;
  pfAccountName: string | null;
  esiEligible: boolean;
  esiNumber: string | null;
  lwfEnabled: boolean;
}

export interface EmployeeFinance {
  payrollProfile: PayrollProfile | null;
  identityDocuments: IdentityDocument[];
  revisions: SalaryRevision[];
  payslips: Payslip[];
}

// Omitted keys keep their stored value on the server; null clears an optional field.
export type PayrollProfileInput = Partial<Omit<PayrollProfile, "id" | "employeeId">>;

export interface IdentityDocumentInput {
  slot: IdentitySlot;
  type: IdentityDocumentType;
  number: string;
  nameOnDocument: string;
  dateOfBirth?: string | null;
  parentName?: string | null;
  address?: string | null;
  gender?: "MALE" | "FEMALE" | "OTHER" | null;
  enrollmentNumber?: string | null;
  verified?: boolean;
}

export interface SalaryRevisionInput {
  effectiveFrom: string;
  components: { name: string; annualAmount: number }[];
}

export interface PublishPayslipInput {
  year: number;
  month: number;
  totalWorkingDays: number;
  lossOfPayDays: number;
  earnings: { name: string; amount: number }[];
  contributions: { name: string; amount: number }[];
}

const EMPLOYEE_FINANCE_QUERY = `query EmployeeFinance($employeeId: ID!) {
  employeeFinance(employeeId: $employeeId) {
    payrollProfile {
      id employeeId paymentMode bankBranch payCycle taxRegime pfEnabled pfNumber uan pfJoinedAt pfAccountName
      esiEligible esiNumber lwfEnabled
    }
    identityDocuments {
      id slot type maskedNumber fullNumber nameOnDocument dateOfBirth parentName address gender
      enrollmentNumber fileCount verified verifiedAt
    }
    revisions { id effectiveFrom isCurrent annualAmount components { name annualAmount } }
    payslips {
      id year month periodStart periodEnd totalWorkingDays lossOfPayDays payableDays
      earnings { name amount } contributions { name amount }
      totalEarnings totalContributions netPay publishedAt
      details {
        companyName employeeCode employeeName dateJoined department designation paymentMode bankName ifsc
        bankAccountMasked uan pfNumber esiNumber panMasked
      }
    }
  }
}`;

export const employeeFinanceKey = (employeeId: string) => ["finances", "employee", employeeId] as const;

export function useEmployeeFinance(employeeId: string) {
  return useQuery({
    queryKey: employeeFinanceKey(employeeId),
    enabled: !!employeeId,
    queryFn: async () =>
      (await gqlRequest<{ employeeFinance: EmployeeFinance }>(EMPLOYEE_FINANCE_QUERY, { employeeId })).employeeFinance,
  });
}

// Every write refreshes the HR view and anything an employee's own pages cached
function useFinanceMutation<TInput, TData>(mutationFn: (input: TInput) => Promise<TData>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["finances"] }),
  });
}

export function useSetPayrollProfile(employeeId: string) {
  return useFinanceMutation((input: PayrollProfileInput) =>
    gqlRequest<{ setPayrollProfile: { id: string } }>(
      `mutation ($employeeId: ID!, $input: PayrollProfileInput!) {
        setPayrollProfile(employeeId: $employeeId, input: $input) { id }
      }`,
      { employeeId, input },
    ),
  );
}

export function useSetIdentityDocument(employeeId: string) {
  return useFinanceMutation((input: IdentityDocumentInput) =>
    gqlRequest<{ setIdentityDocument: { id: string } }>(
      `mutation ($employeeId: ID!, $input: IdentityDocumentInput!) {
        setIdentityDocument(employeeId: $employeeId, input: $input) { id }
      }`,
      { employeeId, input },
    ),
  );
}

export function useAddSalaryRevision(employeeId: string) {
  return useFinanceMutation((input: SalaryRevisionInput) =>
    gqlRequest<{ addSalaryRevision: { id: string } }>(
      `mutation ($employeeId: ID!, $input: SalaryRevisionInput!) {
        addSalaryRevision(employeeId: $employeeId, input: $input) { id }
      }`,
      { employeeId, input },
    ),
  );
}

export function useRemoveSalaryRevision() {
  return useFinanceMutation((id: string) =>
    gqlRequest<{ removeSalaryRevision: boolean }>(`mutation ($id: ID!) { removeSalaryRevision(id: $id) }`, { id }),
  );
}

export function usePublishPayslip(employeeId: string) {
  return useFinanceMutation((input: PublishPayslipInput) =>
    gqlRequest<{ publishPayslip: { id: string } }>(
      `mutation ($employeeId: ID!, $input: PublishPayslipInput!) {
        publishPayslip(employeeId: $employeeId, input: $input) { id }
      }`,
      { employeeId, input },
    ),
  );
}

export function useDeletePayslip() {
  return useFinanceMutation((id: string) =>
    gqlRequest<{ deletePayslip: boolean }>(`mutation ($id: ID!) { deletePayslip(id: $id) }`, { id }),
  );
}
