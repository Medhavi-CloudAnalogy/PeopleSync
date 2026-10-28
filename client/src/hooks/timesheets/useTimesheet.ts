import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { graphql } from '@/gql';
import type {
  MyPastDueQuery,
  MyProjectTimeQuery,
  MyProjectTimesheetsQuery,
  MyRejectedQuery,
  MyTimeSummaryQuery,
  MyTimesheetActivityQuery,
  TaskFieldsFragment,
  TimesheetEntryFieldsFragment,
  TimesheetFieldsFragment,
  TimesheetQueueQuery,
  TypedDocumentString,
} from '@/gql/graphql';
import { gqlRequest } from '@/lib/graphql-client';

// Fragments are declared once and shared by every operation below.
graphql(`
  fragment TimesheetEntryFields on TimesheetEntry {
    id date minutes comment status reviewNote reviewedAt reviewedBy { id firstName lastName }
  }
`);
graphql(`
  fragment TaskFields on TaskRef {
    id code name kind project { id code name clientName }
  }
`);
graphql(`
  fragment TimesheetFields on Timesheet {
    weekStart weekEnd status
    days { date isWeeklyOff minutes timeOffMinutes }
    totals { expectedMinutes loggedMinutes billableMinutes nonBillableMinutes timeOffMinutes }
    rows { canReview task { ...TaskFields } entries { ...TimesheetEntryFields } }
  }
`);

const MY_TIMESHEET = graphql(`
  query MyTimesheet($weekStart: String!) { myTimesheet(weekStart: $weekStart) { ...TimesheetFields } }
`);

const TEAM_TIMESHEETS = graphql(`
  query TeamTimesheets($weekStart: String!, $page: Int, $pageSize: Int, $search: String) {
    teamTimesheets(weekStart: $weekStart, page: $page, pageSize: $pageSize, search: $search) {
      total page pageSize
      items {
        status loggedMinutes expectedMinutes pendingCount
        employee { id employeeCode firstName lastName }
      }
    }
  }
`);

const EMPLOYEE_TIMESHEET = graphql(`
  query EmployeeTimesheet($employeeId: ID!, $weekStart: String!) {
    employeeTimesheet(employeeId: $employeeId, weekStart: $weekStart) { ...TimesheetFields }
  }
`);

const TIMESHEET_QUEUE = graphql(`
  query TimesheetQueue($page: Int, $pageSize: Int) {
    timesheetQueue(page: $page, pageSize: $pageSize) {
      total page pageSize
      items {
        weekStart totalMinutes
        employee { id employeeCode firstName lastName }
        task { ...TaskFields }
        entries { ...TimesheetEntryFields }
      }
    }
  }
`);

const SAVE_ENTRIES = graphql(`
  mutation SaveTimesheetEntries($weekStart: String!, $entries: [TimesheetEntryInput!]!) {
    saveTimesheetEntries(weekStart: $weekStart, entries: $entries) { ...TimesheetFields }
  }
`);

const SUBMIT_TIMESHEET = graphql(`
  mutation SubmitTimesheet($weekStart: String!, $dates: [String!]) {
    submitTimesheet(weekStart: $weekStart, dates: $dates) { ...TimesheetFields }
  }
`);

const REVIEW_TIMESHEET = graphql(`
  mutation ReviewTimesheet($employeeId: ID!, $weekStart: String!, $taskId: ID!, $approve: Boolean!, $note: String) {
    reviewTimesheet(employeeId: $employeeId, weekStart: $weekStart, taskId: $taskId, approve: $approve, note: $note)
  }
`);

const MY_ACTIVITY = graphql(`
  query MyTimesheetActivity($weekStart: String!) {
    myTimesheetActivity(weekStart: $weekStart) {
      action taskCount days note createdAt actor { id firstName lastName }
    }
  }
`);

const MY_REJECTED = graphql(`
  query MyRejected($page: Int, $pageSize: Int) {
    myRejectedTimesheets(page: $page, pageSize: $pageSize) {
      total page pageSize
      items { weekStart totalMinutes task { ...TaskFields } entries { ...TimesheetEntryFields } }
    }
  }
`);

const MY_PAST_DUE = graphql(`
  query MyPastDue { myPastDueTimesheets { weekStart weekEnd reason loggedMinutes expectedMinutes } }
`);

const MY_PROJECT_TIME = graphql(`
  query MyProjectTime($from: String!, $to: String!) {
    myProjectTime(from: $from, to: $to) {
      totalMinutes approvedMinutes
      project { id code name clientName }
      tasks { minutes task { id code name kind } }
    }
  }
`);

const MY_PROJECT_TIMESHEETS = graphql(`
  query MyProjectTimesheets($projectId: ID!, $from: String!, $to: String!) {
    myProjectTimesheets(projectId: $projectId, from: $from, to: $to) {
      totalMinutes billableMinutes nonBillableMinutes
      weeks {
        weekStart weekEnd submittedAt billableMinutes nonBillableMinutes totalMinutes status
        tasks { minutes task { id code name kind } }
      }
    }
  }
`);

const MY_TIME_SUMMARY = graphql(`
  query MyTimeSummary($from: String!, $to: String!) {
    myTimeSummary(from: $from, to: $to) {
      weeks { weekStart expectedMinutes billableMinutes nonBillableMinutes timeOffMinutes loggedMinutes }
      totals { expectedMinutes loggedMinutes billableMinutes nonBillableMinutes timeOffMinutes }
    }
  }
`);

// Public types are derived from the schema, so they cannot drift from the server.
export type Timesheet = TimesheetFieldsFragment;
export type TimesheetEntry = TimesheetEntryFieldsFragment;
export type TaskRef = TaskFieldsFragment;
export type ProjectRef = TaskRef['project'];
export type EntryStatus = TimesheetEntry['status'];
export type TimesheetTotals = Timesheet['totals'];
export type TimesheetApproval = TimesheetQueueQuery['timesheetQueue']['items'][number];
export type TimesheetActivityItem = MyTimesheetActivityQuery['myTimesheetActivity'][number];
export type RejectedTimesheet = MyRejectedQuery['myRejectedTimesheets']['items'][number];
export type PastDueWeek = MyPastDueQuery['myPastDueTimesheets'][number];
export type ProjectTime = MyProjectTimeQuery['myProjectTime'][number];
export type TimeSummary = MyTimeSummaryQuery['myTimeSummary'];
export type ProjectTimesheets = MyProjectTimesheetsQuery['myProjectTimesheets'];
export type ProjectTimesheetWeek = ProjectTimesheets['weeks'][number];

// weekStart is always the Monday, as YYYY-MM-DD
export const useMyTimesheet = (weekStart: string) =>
  useQuery({
    queryKey: ['timesheet', 'week', weekStart],
    queryFn: () => gqlRequest(MY_TIMESHEET, { weekStart }),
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
    queryFn: () => gqlRequest(TEAM_TIMESHEETS, v),
    select: (d) => d.teamTimesheets,
  });

export const useEmployeeTimesheet = (employeeId: string | undefined, weekStart: string) =>
  useQuery({
    queryKey: ['timesheet', 'employee', employeeId, weekStart],
    enabled: !!employeeId,
    queryFn: () => gqlRequest(EMPLOYEE_TIMESHEET, { employeeId: employeeId!, weekStart }),
    select: (d) => d.employeeTimesheet,
  });

export const useTimesheetQueue = (v: { page?: number; pageSize?: number } = {}) =>
  useQuery({
    queryKey: ['timesheet', 'queue', v],
    queryFn: () => gqlRequest(TIMESHEET_QUEUE, v),
    select: (d) => d.timesheetQueue,
  });

const useTimesheetMutation = <T, V>(document: TypedDocumentString<T, V>) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: V) => gqlRequest(document, vars),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['timesheet'] }),
  });
};

export const useSaveTimesheetEntries = () => useTimesheetMutation(SAVE_ENTRIES);

export const useSubmitTimesheet = () => useTimesheetMutation(SUBMIT_TIMESHEET);

export const useReviewTimesheet = () => useTimesheetMutation(REVIEW_TIMESHEET);

export const useMyTimesheetActivity = (weekStart: string) =>
  useQuery({
    queryKey: ['timesheet', 'activity', weekStart],
    queryFn: () => gqlRequest(MY_ACTIVITY, { weekStart }),
    select: (d) => d.myTimesheetActivity,
  });

export const useMyRejectedTimesheets = (v: { page?: number; pageSize?: number } = {}) =>
  useQuery({
    queryKey: ['timesheet', 'rejected', v],
    queryFn: () => gqlRequest(MY_REJECTED, v),
    select: (d) => d.myRejectedTimesheets,
  });

// the list length is the Past Due badge count
export const useMyPastDueTimesheets = () =>
  useQuery({
    queryKey: ['timesheet', 'pastDue'],
    queryFn: () => gqlRequest(MY_PAST_DUE),
    select: (d) => d.myPastDueTimesheets,
  });

export const useMyProjectTime = (from: string, to: string) =>
  useQuery({
    queryKey: ['timesheet', 'projectTime', from, to],
    queryFn: () => gqlRequest(MY_PROJECT_TIME, { from, to }),
    select: (d) => d.myProjectTime,
  });

export const useMyProjectTimesheets = (projectId: string | undefined, from: string, to: string) =>
  useQuery({
    queryKey: ['timesheet', 'projectTimesheets', projectId, from, to],
    enabled: !!projectId,
    queryFn: () => gqlRequest(MY_PROJECT_TIMESHEETS, { projectId: projectId!, from, to }),
    select: (d) => d.myProjectTimesheets,
  });

export const useMyTimeSummary = (from: string, to: string) =>
  useQuery({
    queryKey: ['timesheet', 'summary', from, to],
    queryFn: () => gqlRequest(MY_TIME_SUMMARY, { from, to }),
    select: (d) => d.myTimeSummary,
  });
