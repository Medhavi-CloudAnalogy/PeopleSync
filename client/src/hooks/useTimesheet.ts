import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { gqlRequest } from '@/lib/graphql-client'; 

const ENTRY = `id date minutes comment status reviewNote reviewedAt reviewedBy { id firstName lastName }`;
const TASK = `id code name kind project { id code name clientName }`;
const SHEET = `weekStart weekEnd status
  days { date isWeeklyOff minutes timeOffMinutes }
  totals { expectedMinutes loggedMinutes billableMinutes nonBillableMinutes timeOffMinutes }
  rows { task { ${TASK} } entries { ${ENTRY} } }`;

// weekStart is always the Monday, as YYYY-MM-DD
export const useMyTimesheet = (weekStart: string) =>
  useQuery({
    queryKey: ['timesheet', 'week', weekStart],
    queryFn: () => gqlRequest<{ myTimesheet: any }>(
      `query($weekStart: String!) { myTimesheet(weekStart: $weekStart) { ${SHEET} } }`, { weekStart }),
    select: (d) => d.myTimesheet,
  });

export const useTimesheetQueue = (v: { page?: number; pageSize?: number } = {}) =>
  useQuery({
    queryKey: ['timesheet', 'queue', v],
    queryFn: () => gqlRequest<{ timesheetQueue: any }>(
      `query($page: Int, $pageSize: Int) { timesheetQueue(page: $page, pageSize: $pageSize) {
        total page pageSize items {
          weekStart totalMinutes employee { id employeeCode firstName lastName }
          task { ${TASK} } entries { ${ENTRY} } } } }`, v),
    select: (d) => d.timesheetQueue,
  });

const useTimesheetMutation = <V,>(query: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: V) => gqlRequest(query, vars as any),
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
    queryFn: () => gqlRequest<{ myTimesheetActivity: any[] }>(
      `query($weekStart: String!) { myTimesheetActivity(weekStart: $weekStart) {
        action taskCount days note createdAt actor { id firstName lastName } } }`, { weekStart }),
    select: (d) => d.myTimesheetActivity,
  });

export const useMyRejectedTimesheets = (v: { page?: number; pageSize?: number } = {}) =>
  useQuery({
    queryKey: ['timesheet', 'rejected', v],
    queryFn: () => gqlRequest<{ myRejectedTimesheets: any }>(
      `query($page: Int, $pageSize: Int) { myRejectedTimesheets(page: $page, pageSize: $pageSize) {
        total page pageSize items { weekStart totalMinutes task { ${TASK} } entries { ${ENTRY} } } } }`, v),
    select: (d) => d.myRejectedTimesheets,
  });

// the list length is the Past Due badge count
export const useMyPastDueTimesheets = () =>
  useQuery({
    queryKey: ['timesheet', 'pastDue'],
    queryFn: () => gqlRequest<{ myPastDueTimesheets: any[] }>(
      `query { myPastDueTimesheets { weekStart weekEnd reason loggedMinutes expectedMinutes } }`),
    select: (d) => d.myPastDueTimesheets,
  });

export const useMyProjectTime = (from: string, to: string) =>
  useQuery({
    queryKey: ['timesheet', 'projectTime', from, to],
    queryFn: () => gqlRequest<{ myProjectTime: any[] }>(
      `query($from: String!, $to: String!) { myProjectTime(from: $from, to: $to) {
        totalMinutes approvedMinutes project { id code name clientName }
        tasks { minutes task { id code name kind } } } }`, { from, to }),
    select: (d) => d.myProjectTime,
  });

export const useMyTimeSummary = (from: string, to: string) =>
  useQuery({
    queryKey: ['timesheet', 'summary', from, to],
    queryFn: () => gqlRequest<{ myTimeSummary: any }>(
      `query($from: String!, $to: String!) { myTimeSummary(from: $from, to: $to) {
        weeks { weekStart expectedMinutes billableMinutes nonBillableMinutes timeOffMinutes loggedMinutes }
        totals { expectedMinutes loggedMinutes billableMinutes nonBillableMinutes timeOffMinutes } } }`, { from, to }),
    select: (d) => d.myTimeSummary,
  });