import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { gqlRequest } from '@/lib/graphql-client';
import type { TeamTimesheetPage } from '@/lib/timesheet';

const ENTRY = `id date minutes comment status reviewNote reviewedAt reviewedBy { id firstName lastName }`;
const TASK = `id code name kind project { id code name clientName }`;
const SHEET = `weekStart weekEnd status
  days { date isWeeklyOff minutes timeOffMinutes }
  totals { expectedMinutes loggedMinutes billableMinutes nonBillableMinutes timeOffMinutes }
  rows { canReview task { ${TASK} } entries { ${ENTRY} } }`;

type PersonRef = { id: string; employeeCode?: string; firstName: string; lastName: string };
export type ProjectRef = { id: string; code: string; name: string; clientName: string | null };
export type TaskRef = { id: string; code: string; name: string; kind: 'BILLABLE' | 'NON_BILLABLE' | 'LEARNING'; project: ProjectRef };
export type EntryStatus = 'DRAFT' | 'SUBMITTED' | 'APPROVED' | 'REJECTED';
export type TimesheetEntry = {
  id: string; date: string; minutes: number; comment: string | null; status: EntryStatus;
  reviewNote: string | null; reviewedAt: string | null; reviewedBy: PersonRef | null;
};
export type TimesheetTotals = {
  expectedMinutes: number; loggedMinutes: number; billableMinutes: number;
  nonBillableMinutes: number; timeOffMinutes: number;
};
export type Timesheet = {
  weekStart: string; weekEnd: string;
  status: 'EMPTY' | 'DRAFT' | 'SUBMITTED' | 'PARTIALLY_APPROVED' | 'APPROVED' | 'REJECTED';
  days: { date: string; isWeeklyOff: boolean; minutes: number; timeOffMinutes: number }[];
  rows: { task: TaskRef; entries: TimesheetEntry[]; canReview: boolean }[];
  totals: TimesheetTotals;
};
export type TimesheetApproval = {
  employee: PersonRef; weekStart: string; task: TaskRef; entries: TimesheetEntry[]; totalMinutes: number;
};
export type TimesheetActivityItem = {
  action: 'SUBMITTED' | 'APPROVED' | 'REJECTED'; actor: PersonRef; taskCount: number;
  days: number; note: string | null; createdAt: string;
};
export type RejectedTimesheet = { weekStart: string; task: TaskRef; entries: TimesheetEntry[]; totalMinutes: number };
export type PastDueWeek = {
  weekStart: string; weekEnd: string; reason: 'MISSING' | 'UNSUBMITTED'; loggedMinutes: number; expectedMinutes: number;
};
export type ProjectTime = {
  project: ProjectRef; totalMinutes: number; approvedMinutes: number;
  tasks: { task: Omit<TaskRef, 'project'>; minutes: number }[];
};
export type TimeSummary = {
  weeks: (Omit<TimesheetTotals, 'loggedMinutes'> & { weekStart: string; loggedMinutes: number })[];
  totals: TimesheetTotals;
};
type Page<T> = { items: T[]; total: number; page: number; pageSize: number };

// weekStart is always the Monday, as YYYY-MM-DD
export const useMyTimesheet = (weekStart: string) =>
  useQuery({
    queryKey: ['timesheet', 'week', weekStart],
    queryFn: () => gqlRequest<{ myTimesheet: Timesheet }>(
      `query($weekStart: String!) { myTimesheet(weekStart: $weekStart) { ${SHEET} } }`, { weekStart }),
    select: (d) => d.myTimesheet,
  });

export const useTeamTimesheets = (v: {
  weekStart: string;
  page?: number;
  pageSize?: number;
  search?: string;
}) =>
  useQuery({
    queryKey: ['timesheet', 'team', v],
    queryFn: () => gqlRequest<{ teamTimesheets: TeamTimesheetPage }>(
      `query($weekStart: String!, $page: Int, $pageSize: Int, $search: String) {
        teamTimesheets(weekStart: $weekStart, page: $page, pageSize: $pageSize, search: $search) {
          total page pageSize items {
            status loggedMinutes expectedMinutes pendingCount
            employee { id employeeCode firstName lastName }
          }
        }
      }`,
      v,
    ),
    select: (d) => d.teamTimesheets,
  });

export const useEmployeeTimesheet = (employeeId: string | undefined, weekStart: string) =>
  useQuery({
    queryKey: ['timesheet', 'employee', employeeId, weekStart],
    enabled: !!employeeId,
    queryFn: () => gqlRequest<{ employeeTimesheet: Timesheet }>(
      `query($employeeId: ID!, $weekStart: String!) {
        employeeTimesheet(employeeId: $employeeId, weekStart: $weekStart) { ${SHEET} }
      }`,
      { employeeId, weekStart },
    ),
    select: (d) => d.employeeTimesheet,
  });

export const useTimesheetQueue = (v: { page?: number; pageSize?: number } = {}) =>
  useQuery({
    queryKey: ['timesheet', 'queue', v],
    queryFn: () => gqlRequest<{ timesheetQueue: Page<TimesheetApproval> }>(
      `query($page: Int, $pageSize: Int) { timesheetQueue(page: $page, pageSize: $pageSize) {
        total page pageSize items {
          weekStart totalMinutes employee { id employeeCode firstName lastName }
          task { ${TASK} } entries { ${ENTRY} } } } }`, v),
    select: (d) => d.timesheetQueue,
  });

const useTimesheetMutation = <V extends Record<string, unknown>>(query: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: V) => gqlRequest(query, vars),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['timesheet'] }),
  });
};

export const useSaveTimesheetEntries = () =>
  useTimesheetMutation<{ weekStart: string; entries: { taskId: string; date: string; minutes: number; comment?: string }[] }>(
    `mutation($weekStart: String!, $entries: [TimesheetEntryInput!]!) {
      saveTimesheetEntries(weekStart: $weekStart, entries: $entries) { ${SHEET} } }`);

export const useSubmitTimesheet = () =>
  useTimesheetMutation<{ weekStart: string; dates?: string[] }>(
    `mutation($weekStart: String!, $dates: [String!]) { submitTimesheet(weekStart: $weekStart, dates: $dates) { ${SHEET} } }`);

export const useReviewTimesheet = () =>
  useTimesheetMutation<{ employeeId: string; weekStart: string; taskId: string; approve: boolean; note?: string }>(
    `mutation($employeeId: ID!, $weekStart: String!, $taskId: ID!, $approve: Boolean!, $note: String) {
      reviewTimesheet(employeeId: $employeeId, weekStart: $weekStart, taskId: $taskId, approve: $approve, note: $note) }`);

export const useMyTimesheetActivity = (weekStart: string) =>
  useQuery({
    queryKey: ['timesheet', 'activity', weekStart],
    queryFn: () => gqlRequest<{ myTimesheetActivity: TimesheetActivityItem[] }>(
      `query($weekStart: String!) { myTimesheetActivity(weekStart: $weekStart) {
        action taskCount days note createdAt actor { id firstName lastName } } }`, { weekStart }),
    select: (d) => d.myTimesheetActivity,
  });

export const useMyRejectedTimesheets = (v: { page?: number; pageSize?: number } = {}) =>
  useQuery({
    queryKey: ['timesheet', 'rejected', v],
    queryFn: () => gqlRequest<{ myRejectedTimesheets: Page<RejectedTimesheet> }>(
      `query($page: Int, $pageSize: Int) { myRejectedTimesheets(page: $page, pageSize: $pageSize) {
        total page pageSize items { weekStart totalMinutes task { ${TASK} } entries { ${ENTRY} } } } }`, v),
    select: (d) => d.myRejectedTimesheets,
  });

// the list length is the Past Due badge count
export const useMyPastDueTimesheets = () =>
  useQuery({
    queryKey: ['timesheet', 'pastDue'],
    queryFn: () => gqlRequest<{ myPastDueTimesheets: PastDueWeek[] }>(
      `query { myPastDueTimesheets { weekStart weekEnd reason loggedMinutes expectedMinutes } }`),
    select: (d) => d.myPastDueTimesheets,
  });

export const useMyProjectTime = (from: string, to: string) =>
  useQuery({
    queryKey: ['timesheet', 'projectTime', from, to],
    queryFn: () => gqlRequest<{ myProjectTime: ProjectTime[] }>(
      `query($from: String!, $to: String!) { myProjectTime(from: $from, to: $to) {
        totalMinutes approvedMinutes project { id code name clientName }
        tasks { minutes task { id code name kind } } } }`, { from, to }),
    select: (d) => d.myProjectTime,
  });

export const useMyTimeSummary = (from: string, to: string) =>
  useQuery({
    queryKey: ['timesheet', 'summary', from, to],
    queryFn: () => gqlRequest<{ myTimeSummary: TimeSummary }>(
      `query($from: String!, $to: String!) { myTimeSummary(from: $from, to: $to) {
        weeks { weekStart expectedMinutes billableMinutes nonBillableMinutes timeOffMinutes loggedMinutes }
        totals { expectedMinutes loggedMinutes billableMinutes nonBillableMinutes timeOffMinutes } } }`, { from, to }),
    select: (d) => d.myTimeSummary,
  });