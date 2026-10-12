import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { gqlRequest } from "@/lib/graphql-client";

type EmployeeRef = {
  id: string;
  employeeCode: string;
  firstName: string;
  lastName: string;
};

type LeaveType = {
  id: string;
  name: string;
  code: string;
  annualQuota: number;
  isPaid: boolean;
  carryForward: boolean;
  maxCarryForward: number | null;
  isActive: boolean;
};

type LeaveBalance = {
  id: string;
  year: number;
  leaveType: Pick<LeaveType, "id" | "name" | "code">;
  allocated: number;
  carriedOver: number;
  used: number;
  pending: number;
  available: number;
};

type LeaveRequest = {
  id: string;
  fromDate: string;
  toDate: string;
  halfDay: 'FIRST_HALF' | 'SECOND_HALF' | null;
  days: number;
  reason: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';
  reviewNote: string | null;
  reviewedAt: string | null;
  createdAt: string;
  leaveType: Pick<LeaveType, "id" | "name" | "code">;
  employee: EmployeeRef;
  reviewedBy: EmployeeRef | null;
};

type Page<T> = {
  total: number;
  page: number;
  pageSize: number;
  items: T[];
};

const REQ = `id fromDate toDate halfDay days reason status reviewNote reviewedAt createdAt
  leaveType { id name code }
  employee { id employeeCode firstName lastName }
  reviewedBy { id employeeCode firstName lastName }`;

export const useLeaveTypes = () =>
  useQuery({
    queryKey: ['leave', 'types'],
    queryFn: () => gqlRequest<{ leaveTypes: LeaveType[] }>(`query { leaveTypes { id name code annualQuota isPaid carryForward maxCarryForward isActive } }`),
    select: (d) => d.leaveTypes,
  });

export const useMyLeaveBalances = (year?: number) =>
  useQuery({
    queryKey: ['leave', 'balances', year],
    queryFn: () => gqlRequest<{ myLeaveBalances: LeaveBalance[] }>(
      `query($year: Int) { myLeaveBalances(year: $year) { id year allocated carriedOver used pending available leaveType { id name code } } }`, { year }),
    select: (d) => d.myLeaveBalances,
  });

export const useMyLeaveRequests = (v: { page?: number; pageSize?: number; status?: string } = {}) =>
  useQuery({
    queryKey: ['leave', 'mine', v],
    queryFn: () => gqlRequest<{ myLeaveRequests: Page<LeaveRequest> }>(
      `query($page: Int, $pageSize: Int, $status: LeaveStatus) { myLeaveRequests(page: $page, pageSize: $pageSize, status: $status) { total page pageSize items { ${REQ} } } }`, v),
    select: (d) => d.myLeaveRequests,
  });

export const useLeaveQueue = (v: { page?: number; pageSize?: number; status?: string } = {}) =>
  useQuery({
    queryKey: ['leave', 'queue', v],
    queryFn: () => gqlRequest<{ leaveQueue: Page<LeaveRequest> }>(
      `query($page: Int, $pageSize: Int, $status: LeaveStatus) { leaveQueue(page: $page, pageSize: $pageSize, status: $status) { total page pageSize items { ${REQ} } } }`, v),
    select: (d) => d.leaveQueue,
  });

export const useLeaveCalendar = (from: string, to: string) =>
  useQuery({
    queryKey: ['leave', 'calendar', from, to],
    queryFn: () => gqlRequest<{ leaveCalendar: LeaveRequest[] }>(
      `query($from: String!, $to: String!) { leaveCalendar(from: $from, to: $to) { ${REQ} } }`, { from, to }),
    select: (d) => d.leaveCalendar,
  });

export const useOnLeaveToday = () =>
  useQuery({
    queryKey: ['leave', 'onLeaveToday'],
    queryFn: () => gqlRequest<{ onLeaveToday: {
      employee: { id: string; employeeCode: string; firstName: string; lastName: string };
      leaveType: string;
      halfDay: 'FIRST_HALF' | 'SECOND_HALF' | null;
    }[] }>(
      `query { onLeaveToday { leaveType halfDay employee { id employeeCode firstName lastName } } }`,
    ),
    select: (d) => d.onLeaveToday,
  });

export const usePendingApprovalsCount = () =>
  useQuery({
    queryKey: ['leave', 'pendingApprovals'],
    queryFn: () => gqlRequest<{ pendingApprovalsCount: number }>(
      `query { pendingApprovalsCount }`,
    ),
    select: (d) => d.pendingApprovalsCount,
    refetchInterval: 60_000,
  });

const useLeaveMutation = <V extends Record<string, unknown>>(query: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: V) => gqlRequest(query, vars),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['leave'] });
      void qc.invalidateQueries({ queryKey: ['dashboardStats'] });
    },
  });
};

export const useApplyLeave = () =>
  useLeaveMutation<{ input: { leaveTypeId: string; fromDate: string; toDate: string; halfDay?: 'FIRST_HALF' | 'SECOND_HALF'; reason: string } }>(
    `mutation($input: ApplyLeaveInput!) { applyLeave(input: $input) { id } }`);
export const useCancelLeave = () =>
  useLeaveMutation<{ id: string }>(`mutation($id: ID!) { cancelLeave(id: $id) { id } }`);
export const useReviewLeave = () =>
  useLeaveMutation<{ id: string; approve: boolean; note?: string }>(
    `mutation($id: ID!, $approve: Boolean!, $note: String) { reviewLeave(id: $id, approve: $approve, note: $note) { id status } }`);
export const useAllocateLeaveBalances = () =>
  useLeaveMutation<{ year: number }>(`mutation($year: Int!) { allocateLeaveBalances(year: $year) }`);