import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { gqlRequest } from "@/lib/graphql-client";
import type { EmployeeRef } from "@/hooks/attendance/useAttendance";

export type RegularizationStatus = "PENDING" | "APPROVED" | "REJECTED" | "CANCELLED";

export type RegularizationEntry = { clockIn: string; clockOut: string };

export type RegularizationRequest = {
  id: string;
  date: string;
  clockIn: string;
  clockOut: string;
  entries: RegularizationEntry[];
  reason: string;
  status: RegularizationStatus;
  reviewNote: string | null;
  reviewedAt: string | null;
  createdAt: string;
  employee: EmployeeRef;
  reviewedBy: EmployeeRef | null;
};

export type RegularizationPage = { items: RegularizationRequest[]; total: number; page: number; pageSize: number };

/** each entry's clockIn/clockOut are ISO datetimes with an offset: use companyDateTime() from "@/lib/attendance". */
export type RegularizationInput = { date: string; entries: RegularizationEntry[]; reason: string };

export type RegularizationBalance = { limit: number; used: number; remaining: number };

type ListParams = { page?: number; pageSize?: number; status?: RegularizationStatus };

const FIELDS = `
  id date clockIn clockOut reason status reviewNote reviewedAt createdAt
  entries { clockIn clockOut }
  employee { id employeeCode firstName lastName }
  reviewedBy { id employeeCode firstName lastName }
`;

export function useMyRegularizationBalance(enabled = true) {
  return useQuery({
    queryKey: ["regularizations", "balance"],
    enabled,
    queryFn: async () => {
      const data = await gqlRequest<{ myRegularizationBalance: RegularizationBalance }>(
        `query { myRegularizationBalance { limit used remaining } }`
      );
      return data.myRegularizationBalance;
    },
  });
}

export function useMyRegularizations(params: ListParams = {}, enabled = true) {
  return useQuery({
    queryKey: ["regularizations", "mine", params],
    enabled,
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const data = await gqlRequest<{ myRegularizations: RegularizationPage }>(
        `query ($page: Int, $pageSize: Int, $status: RegularizationStatus) {
          myRegularizations(page: $page, pageSize: $pageSize, status: $status) {
            total page pageSize
            items { ${FIELDS} }
          }
        }`,
        params
      );
      return data.myRegularizations;
    },
  });
}

/** Requests the viewer may review (defaults to PENDING). Managers see their reports', HR roles see everyone's.
 *  Employees get a FORBIDDEN error, so pass enabled = false unless the role is a reviewer (see REVIEWER_ROLES). */
export function useRegularizationQueue(params: ListParams = {}, enabled = true) {
  return useQuery({
    queryKey: ["regularizations", "queue", params],
    enabled,
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const data = await gqlRequest<{ regularizationQueue: RegularizationPage }>(
        `query ($page: Int, $pageSize: Int, $status: RegularizationStatus) {
          regularizationQueue(page: $page, pageSize: $pageSize, status: $status) {
            total page pageSize
            items { ${FIELDS} }
          }
        }`,
        params
      );
      return data.regularizationQueue;
    },
  });
}

export function useRequestRegularization() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: RegularizationInput) =>
      gqlRequest<{ requestRegularization: RegularizationRequest }>(
        `mutation ($input: RegularizationInput!) {
          requestRegularization(input: $input) { ${FIELDS} }
        }`,
        { input }
      ),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["regularizations"] });
      qc.invalidateQueries({ queryKey: ["attendance", "log"] }); // shows the pending status on that day
    },
  });
}

export function useCancelRegularization() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      gqlRequest<{ cancelRegularization: RegularizationRequest }>(
        `mutation ($id: ID!) { cancelRegularization(id: $id) { ${FIELDS} } }`,
        { id }
      ),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["regularizations"] }),
  });
}

/** note is required by the server when approve is false. */
export function useReviewRegularization() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { id: string; approve: boolean; note?: string }) =>
      gqlRequest<{ reviewRegularization: RegularizationRequest }>(
        `mutation ($id: ID!, $approve: Boolean!, $note: String) {
          reviewRegularization(id: $id, approve: $approve, note: $note) { ${FIELDS} }
        }`,
        vars
      ),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["regularizations"] });
      qc.invalidateQueries({ queryKey: ["attendance"] }); // an approval changes the attendance log
      qc.invalidateQueries({ queryKey: ["dashboardStats"] });
    },
  });
}