import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { gqlRequest } from "@/lib/graphql-client";

export type LeaveStatus = "PENDING" | "APPROVED" | "REJECTED" | "CANCELLED";
export type Gender = "MALE" | "FEMALE" | "OTHER";
export type HalfDayPart = "FIRST_HALF" | "SECOND_HALF";
export type LeaveAccrual = "UPFRONT" | "MONTHLY";
export type LeaveDecision = "APPROVE" | "REJECT";
export type LeaveCalendarScope = "MINE" | "TEAM" | "ORG";
export type LeaveCalendarGroup = "TRAINEE" | "PERMANENT";

export interface LeaveCalendarDay {
  id: string;
  year: number;
  date: string;
  name: string;
  group: LeaveCalendarGroup;
}

export interface LeaveCalendarEmployee {
  id: string;
  employeeCode: string;
  firstName: string;
  lastName: string;
  group: LeaveCalendarGroup;
}

export interface LeaveType {
  id: string;
  name: string;
  code: string;
  description: string | null;
  applicableGender: Gender | null;
  annualQuota: number;
  isPaid: boolean;
  isUnlimited: boolean;
  accrual: LeaveAccrual;
  carryForward: boolean;
  maxCarryForward: number | null;
  allowHalfDay: boolean;
  maxConsecutiveDays: number | null;
  minNoticeDays: number;
  backdatedLimitDays: number | null;
  isActive: boolean;
}

export type LeaveTypeInput = Partial<Omit<LeaveType, "id">> &
  Pick<LeaveType, "name" | "code" | "annualQuota">;

export interface LeaveEmployee {
  id: string;
  employeeCode: string;
  firstName: string;
  lastName: string;
}

export interface LeaveBalance {
  id: string;
  leaveType: LeaveType;
  year: number;
  annualQuota: number;
  accruedSoFar: number;
  allocated: number;
  carriedOver: number;
  used: number;
  pending: number;
  available: number;
}

export interface LeaveRequest {
  id: string;
  employee: LeaveEmployee;
  leaveType: LeaveType;
  fromDate: string;
  toDate: string;
  halfDay: HalfDayPart | null;
  days: number;
  reason: string;
  status: LeaveStatus;
  reviewedBy: LeaveEmployee | null;
  reviewedAt: string | null;
  reviewNote: string | null;
  cancelledAt: string | null;
  cancelReason: string | null;
  createdAt: string;
}

export interface LeaveRequestList {
  items: LeaveRequest[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ApplyLeaveInput {
  leaveTypeId: string;
  fromDate: string;
  toDate: string;
  halfDay?: HalfDayPart | null;
  reason: string;
}

export interface LeaveListParams {
  page?: number;
  pageSize?: number;
  search?: string;
}

export interface MyLeaveRequestsParams extends LeaveListParams {
  status?: LeaveStatus;
  year?: number;
}

const LEAVE_TYPE_FIELDS = `
  id name code description applicableGender annualQuota isPaid isUnlimited accrual carryForward maxCarryForward
  allowHalfDay maxConsecutiveDays minNoticeDays backdatedLimitDays isActive
`;
const EMPLOYEE_FIELDS = "id employeeCode firstName lastName";
const LEAVE_REQUEST_FIELDS = `
  id fromDate toDate halfDay days reason status reviewedAt reviewNote cancelledAt cancelReason createdAt
  employee { ${EMPLOYEE_FIELDS} }
  reviewedBy { ${EMPLOYEE_FIELDS} }
  leaveType { ${LEAVE_TYPE_FIELDS} }
`;
const LEAVE_BALANCE_FIELDS = `
  id year annualQuota accruedSoFar allocated carriedOver used pending available
  leaveType { ${LEAVE_TYPE_FIELDS} }
`;

export function useLeaveTypes(includeInactive = false) {
  return useQuery({
    queryKey: ["leave-types", { includeInactive }],
    queryFn: async () => {
      const data = await gqlRequest<{ leaveTypes: LeaveType[] }>(
        `query LeaveTypes($includeInactive: Boolean) {
          leaveTypes(includeInactive: $includeInactive) { ${LEAVE_TYPE_FIELDS} }
        }`,
        { includeInactive },
      );
      return data.leaveTypes;
    },
  });
}

export function useMyLeaveGender() {
  return useQuery({
    queryKey: ["leave", "myGender"],
    queryFn: async () => {
      const data = await gqlRequest<{ myLeaveGender: Gender | null }>(
        "query MyLeaveGender { myLeaveGender }",
      );
      return data.myLeaveGender;
    },
  });
}

export function useMyLeaveBalances(year?: number) {
  return useQuery({
    queryKey: ["leave-balances", "me", year ?? "current"],
    queryFn: async () => {
      const data = await gqlRequest<{ myLeaveBalances: LeaveBalance[] }>(
        `query MyLeaveBalances($year: Int) {
          myLeaveBalances(year: $year) { ${LEAVE_BALANCE_FIELDS} }
        }`,
        { year },
      );
      return data.myLeaveBalances;
    },
  });
}

export function useEmployeeLeaveBalances(employeeId: string | undefined, year?: number) {
  return useQuery({
    queryKey: ["leave-balances", "employee", employeeId, year ?? "current"],
    enabled: Boolean(employeeId),
    queryFn: async () => {
      const data = await gqlRequest<{ employeeLeaveBalances: LeaveBalance[] }>(
        `query EmployeeLeaveBalances($employeeId: ID!, $year: Int) {
          employeeLeaveBalances(employeeId: $employeeId, year: $year) { ${LEAVE_BALANCE_FIELDS} }
        }`,
        { employeeId, year },
      );
      return data.employeeLeaveBalances;
    },
  });
}

export function useMyLeaveRequests(params: MyLeaveRequestsParams = {}) {
  return useQuery({
    queryKey: ["leave-requests", "me", params],
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const data = await gqlRequest<{ myLeaveRequests: LeaveRequestList }>(
        `query MyLeaveRequests($page: Int, $pageSize: Int, $search: String, $status: LeaveStatus, $year: Int) {
          myLeaveRequests(page: $page, pageSize: $pageSize, search: $search, status: $status, year: $year) {
            total page pageSize items { ${LEAVE_REQUEST_FIELDS} }
          }
        }`,
        { ...params },
      );
      return data.myLeaveRequests;
    },
  });
}

export function useLeaveRequest(id: string | null, enabled = true) {
  return useQuery({
    queryKey: ["leave-request", id],
    enabled: Boolean(id) && enabled,
    queryFn: async () => {
      const data = await gqlRequest<{ leaveRequest: LeaveRequest }>(
        `query LeaveRequest($id: ID!) {
          leaveRequest(id: $id) { ${LEAVE_REQUEST_FIELDS} }
        }`,
        { id },
      );
      return data.leaveRequest;
    },
  });
}

export function usePendingLeaveApprovals(params: LeaveListParams = {}) {
  return useQuery({
    queryKey: ["leave-approvals", params],
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const data = await gqlRequest<{ pendingLeaveApprovals: LeaveRequestList }>(
        `query PendingLeaveApprovals($page: Int, $pageSize: Int, $search: String) {
          pendingLeaveApprovals(page: $page, pageSize: $pageSize, search: $search) {
            total page pageSize items { ${LEAVE_REQUEST_FIELDS} }
          }
        }`,
        { ...params },
      );
      return data.pendingLeaveApprovals;
    },
  });
}

export function useLeaveQueue(params: { page?: number; pageSize?: number; status?: LeaveStatus } = {}) {
  return useQuery({
    queryKey: ["leave-queue", params],
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const data = await gqlRequest<{ leaveQueue: LeaveRequestList }>(
        `query LeaveQueue($page: Int, $pageSize: Int, $status: LeaveStatus) {
          leaveQueue(page: $page, pageSize: $pageSize, status: $status) {
            total page pageSize items { ${LEAVE_REQUEST_FIELDS} }
          }
        }`,
        { ...params },
      );
      return data.leaveQueue;
    },
  });
}

export function useLeaveCalendar(params: {
  from: string;
  to: string;
  scope?: LeaveCalendarScope;
}) {
  return useQuery({
    queryKey: ["leave-calendar", params],
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const data = await gqlRequest<{ leaveCalendar: LeaveRequest[] }>(
        `query LeaveCalendar($from: String!, $to: String!, $scope: LeaveCalendarScope) {
          leaveCalendar(from: $from, to: $to, scope: $scope) { ${LEAVE_REQUEST_FIELDS} }
        }`,
        { ...params },
      );
      return data.leaveCalendar;
    },
  });
}

export function useMyLeaveCalendarGroup(enabled = true) {
  return useQuery({
    queryKey: ["leave-calendar-group", "me"],
    enabled,
    queryFn: async () => {
      const data = await gqlRequest<{ myLeaveCalendarGroup: LeaveCalendarGroup }>(
        "query MyLeaveCalendarGroup { myLeaveCalendarGroup }",
      );
      return data.myLeaveCalendarGroup;
    },
  });
}

export function useLeaveCalendarDays(year: number, group?: LeaveCalendarGroup, enabled = true) {
  return useQuery({
    queryKey: ["leave-calendar-days", year, group ?? "mine"],
    enabled,
    queryFn: async () => {
      const data = await gqlRequest<{ leaveCalendarDays: LeaveCalendarDay[] }>(
        `query LeaveCalendarDays($year: Int!, $group: LeaveCalendarGroup) {
          leaveCalendarDays(year: $year, group: $group) { id year date name group }
        }`,
        { year, group },
      );
      return data.leaveCalendarDays;
    },
  });
}

export function useLeaveCalendarEmployees(search: string, enabled = true) {
  return useQuery({
    queryKey: ["leave-calendar-employees", search],
    enabled,
    queryFn: async () => {
      const data = await gqlRequest<{ leaveCalendarEmployees: LeaveCalendarEmployee[] }>(
        `query LeaveCalendarEmployees($search: String) {
          leaveCalendarEmployees(search: $search) { id employeeCode firstName lastName group }
        }`,
        { search: search || undefined },
      );
      return data.leaveCalendarEmployees;
    },
  });
}

export function useSaveLeaveCalendarDay() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (vars: {
      id?: string;
      input: { year: number; date: string; name: string; group: LeaveCalendarGroup };
    }) => {
      const data = await gqlRequest<{ saveLeaveCalendarDay: LeaveCalendarDay }>(
        `mutation SaveLeaveCalendarDay($id: ID, $input: LeaveCalendarDayInput!) {
          saveLeaveCalendarDay(id: $id, input: $input) { id year date name group }
        }`,
        vars,
      );
      return data.saveLeaveCalendarDay;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["leave-calendar-days"] }),
  });
}

export function useDeleteLeaveCalendarDay() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const data = await gqlRequest<{ deleteLeaveCalendarDay: boolean }>(
        "mutation DeleteLeaveCalendarDay($id: ID!) { deleteLeaveCalendarDay(id: $id) }",
        { id },
      );
      return data.deleteLeaveCalendarDay;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["leave-calendar-days"] }),
  });
}

export function useSetEmployeeLeaveCalendarGroup() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (vars: { employeeId: string; group: LeaveCalendarGroup }) => {
      const data = await gqlRequest<{ setEmployeeLeaveCalendarGroup: LeaveCalendarEmployee }>(
        `mutation SetEmployeeLeaveCalendarGroup($employeeId: ID!, $group: LeaveCalendarGroup!) {
          setEmployeeLeaveCalendarGroup(employeeId: $employeeId, group: $group) {
            id employeeCode firstName lastName group
          }
        }`,
        vars,
      );
      return data.setEmployeeLeaveCalendarGroup;
    },
    onSuccess: () => Promise.all([
      queryClient.invalidateQueries({ queryKey: ["leave-calendar-employees"] }),
      queryClient.invalidateQueries({ queryKey: ["leave-calendar-group"] }),
      queryClient.invalidateQueries({ queryKey: ["leave-calendar-days"] }),
    ]),
  });
}

export function useOnLeaveToday() {
  return useQuery({
    queryKey: ["leave", "onLeaveToday"],
    queryFn: async () => {
      const data = await gqlRequest<{
        onLeaveToday: {
          employee: LeaveEmployee;
          leaveType: string;
          halfDay: HalfDayPart | null;
        }[];
      }>(
        `query OnLeaveToday {
          onLeaveToday { leaveType halfDay employee { ${EMPLOYEE_FIELDS} } }
        }`,
      );
      return data.onLeaveToday;
    },
  });
}

export function usePendingApprovalsCount() {
  return useQuery({
    queryKey: ["leave", "pendingApprovals"],
    queryFn: async () => {
      const data = await gqlRequest<{ pendingApprovalsCount: number }>(
        "query PendingApprovalsCount { pendingApprovalsCount }",
      );
      return data.pendingApprovalsCount;
    },
    refetchInterval: 60_000,
  });
}

function useInvalidateLeave() {
  const queryClient = useQueryClient();
  return (keys: string[]) =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ["leave"] }),
      queryClient.invalidateQueries({ queryKey: ["leave-request"] }),
      queryClient.invalidateQueries({ queryKey: ["dashboardStats"] }),
      ...keys.map((key) => queryClient.invalidateQueries({ queryKey: [key] })),
    ]);
}

export function useCreateLeaveType() {
  const invalidate = useInvalidateLeave();
  return useMutation({
    mutationFn: async (input: LeaveTypeInput) => {
      const data = await gqlRequest<{ createLeaveType: LeaveType }>(
        `mutation CreateLeaveType($input: LeaveTypeInput!) {
          createLeaveType(input: $input) { ${LEAVE_TYPE_FIELDS} }
        }`,
        { input },
      );
      return data.createLeaveType;
    },
    onSuccess: () => invalidate(["leave-types", "leave-balances"]),
  });
}

export function useUpdateLeaveType() {
  const invalidate = useInvalidateLeave();
  return useMutation({
    mutationFn: async (vars: { id: string; input: Partial<LeaveTypeInput> }) => {
      const data = await gqlRequest<{ updateLeaveType: LeaveType }>(
        `mutation UpdateLeaveType($id: ID!, $input: LeaveTypeUpdateInput!) {
          updateLeaveType(id: $id, input: $input) { ${LEAVE_TYPE_FIELDS} }
        }`,
        vars,
      );
      return data.updateLeaveType;
    },
    onSuccess: () =>
      invalidate(["leave-types", "leave-balances", "leave-requests", "leave-calendar"]),
  });
}

export function useApplyLeave() {
  const invalidate = useInvalidateLeave();
  return useMutation({
    mutationFn: async (input: ApplyLeaveInput) => {
      const data = await gqlRequest<{ applyLeave: LeaveRequest }>(
        `mutation ApplyLeave($input: ApplyLeaveInput!) {
          applyLeave(input: $input) { ${LEAVE_REQUEST_FIELDS} }
        }`,
        { input },
      );
      return data.applyLeave;
    },
    onSuccess: () =>
      invalidate(["leave-requests", "leave-balances", "leave-approvals", "leave-calendar"]),
  });
}

export function useCancelLeave() {
  const invalidate = useInvalidateLeave();
  return useMutation({
    mutationFn: async (vars: { id: string; reason?: string }) => {
      const data = await gqlRequest<{ cancelLeave: LeaveRequest }>(
        `mutation CancelLeave($id: ID!, $reason: String) {
          cancelLeave(id: $id, reason: $reason) { ${LEAVE_REQUEST_FIELDS} }
        }`,
        vars,
      );
      return data.cancelLeave;
    },
    onSuccess: () =>
      invalidate(["leave-requests", "leave-balances", "leave-approvals", "leave-calendar"]),
  });
}

export function useReviewLeave() {
  const invalidate = useInvalidateLeave();
  return useMutation({
    mutationFn: async (vars: { id: string; decision: LeaveDecision; note?: string }) => {
      const data = await gqlRequest<{ reviewLeave: LeaveRequest }>(
        `mutation ReviewLeave($id: ID!, $decision: LeaveDecision!, $note: String) {
          reviewLeave(id: $id, decision: $decision, note: $note) { ${LEAVE_REQUEST_FIELDS} }
        }`,
        vars,
      );
      return data.reviewLeave;
    },
    onSuccess: () =>
      invalidate(["leave-approvals", "leave-requests", "leave-balances", "leave-calendar"]),
  });
}

export function useAdjustLeaveBalance() {
  const invalidate = useInvalidateLeave();
  return useMutation({
    mutationFn: async (input: {
      employeeId: string;
      leaveTypeId: string;
      year: number;
      days: number;
      reason: string;
    }) => {
      const data = await gqlRequest<{ adjustLeaveBalance: LeaveBalance }>(
        `mutation AdjustLeaveBalance($input: AdjustLeaveBalanceInput!) {
          adjustLeaveBalance(input: $input) { ${LEAVE_BALANCE_FIELDS} }
        }`,
        { input },
      );
      return data.adjustLeaveBalance;
    },
    onSuccess: () => invalidate(["leave-balances"]),
  });
}

export function useAllocateLeaveBalances() {
  const invalidate = useInvalidateLeave();
  return useMutation({
    mutationFn: async (year: number) => {
      const data = await gqlRequest<{ allocateLeaveBalances: number }>(
        "mutation AllocateLeaveBalances($year: Int!) { allocateLeaveBalances(year: $year) }",
        { year },
      );
      return data.allocateLeaveBalances;
    },
    onSuccess: () => invalidate(["leave-balances"]),
  });
}
