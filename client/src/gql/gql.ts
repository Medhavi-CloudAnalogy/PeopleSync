/* eslint-disable */
import * as types from './graphql';



/**
 * Map of all GraphQL operations in the project.
 *
 * This map has several performance disadvantages:
 * 1. It is not tree-shakeable, so it will include all operations in the project.
 * 2. It is not minifiable, so the string of a GraphQL query will be multiple times inside the bundle.
 * 3. It does not support dead code elimination, so it will add unused operations.
 *
 * Therefore it is highly recommended to use the babel or swc plugin for production.
 * Learn more about it here: https://the-guild.dev/graphql/codegen/plugins/presets/preset-client#reducing-bundle-size
 */
type Documents = {
    "\n  fragment TimesheetEntryFields on TimesheetEntry {\n    id date minutes comment status reviewNote reviewedAt reviewedBy { id firstName lastName }\n  }\n": typeof types.TimesheetEntryFieldsFragmentDoc,
    "\n  fragment TaskFields on TaskRef {\n    id code name kind project { id code name clientName }\n  }\n": typeof types.TaskFieldsFragmentDoc,
    "\n  fragment TimesheetFields on Timesheet {\n    weekStart weekEnd status\n    days { date isWeeklyOff minutes timeOffMinutes }\n    totals { expectedMinutes loggedMinutes billableMinutes nonBillableMinutes timeOffMinutes }\n    rows { canReview task { ...TaskFields } entries { ...TimesheetEntryFields } }\n  }\n": typeof types.TimesheetFieldsFragmentDoc,
    "\n  query MyTimesheet($weekStart: String!) { myTimesheet(weekStart: $weekStart) { ...TimesheetFields } }\n": typeof types.MyTimesheetDocument,
    "\n  query TeamTimesheets($weekStart: String!, $page: Int, $pageSize: Int, $search: String) {\n    teamTimesheets(weekStart: $weekStart, page: $page, pageSize: $pageSize, search: $search) {\n      total page pageSize\n      items {\n        status loggedMinutes expectedMinutes pendingCount\n        employee { id employeeCode firstName lastName }\n      }\n    }\n  }\n": typeof types.TeamTimesheetsDocument,
    "\n  query EmployeeTimesheet($employeeId: ID!, $weekStart: String!) {\n    employeeTimesheet(employeeId: $employeeId, weekStart: $weekStart) { ...TimesheetFields }\n  }\n": typeof types.EmployeeTimesheetDocument,
    "\n  query TimesheetQueue($page: Int, $pageSize: Int) {\n    timesheetQueue(page: $page, pageSize: $pageSize) {\n      total page pageSize\n      items {\n        weekStart totalMinutes\n        employee { id employeeCode firstName lastName }\n        task { ...TaskFields }\n        entries { ...TimesheetEntryFields }\n      }\n    }\n  }\n": typeof types.TimesheetQueueDocument,
    "\n  mutation SaveTimesheetEntries($weekStart: String!, $entries: [TimesheetEntryInput!]!) {\n    saveTimesheetEntries(weekStart: $weekStart, entries: $entries) { ...TimesheetFields }\n  }\n": typeof types.SaveTimesheetEntriesDocument,
    "\n  mutation SubmitTimesheet($weekStart: String!, $dates: [String!]) {\n    submitTimesheet(weekStart: $weekStart, dates: $dates) { ...TimesheetFields }\n  }\n": typeof types.SubmitTimesheetDocument,
    "\n  mutation ReviewTimesheet($employeeId: ID!, $weekStart: String!, $taskId: ID!, $approve: Boolean!, $note: String) {\n    reviewTimesheet(employeeId: $employeeId, weekStart: $weekStart, taskId: $taskId, approve: $approve, note: $note)\n  }\n": typeof types.ReviewTimesheetDocument,
    "\n  query MyTimesheetActivity($weekStart: String!) {\n    myTimesheetActivity(weekStart: $weekStart) {\n      action taskCount days note createdAt actor { id firstName lastName }\n    }\n  }\n": typeof types.MyTimesheetActivityDocument,
    "\n  query MyRejected($page: Int, $pageSize: Int) {\n    myRejectedTimesheets(page: $page, pageSize: $pageSize) {\n      total page pageSize\n      items { weekStart totalMinutes task { ...TaskFields } entries { ...TimesheetEntryFields } }\n    }\n  }\n": typeof types.MyRejectedDocument,
    "\n  query MyPastDue { myPastDueTimesheets { weekStart weekEnd reason loggedMinutes expectedMinutes } }\n": typeof types.MyPastDueDocument,
    "\n  query MyProjectTime($from: String!, $to: String!) {\n    myProjectTime(from: $from, to: $to) {\n      totalMinutes approvedMinutes\n      project { id code name clientName }\n      tasks { minutes task { id code name kind } }\n    }\n  }\n": typeof types.MyProjectTimeDocument,
    "\n  query MyProjectTimesheets($projectId: ID!, $from: String!, $to: String!) {\n    myProjectTimesheets(projectId: $projectId, from: $from, to: $to) {\n      totalMinutes billableMinutes nonBillableMinutes\n      weeks {\n        weekStart weekEnd submittedAt billableMinutes nonBillableMinutes totalMinutes status\n        tasks { minutes task { id code name kind } }\n      }\n    }\n  }\n": typeof types.MyProjectTimesheetsDocument,
    "\n  query MyTimeSummary($from: String!, $to: String!) {\n    myTimeSummary(from: $from, to: $to) {\n      weeks { weekStart expectedMinutes billableMinutes nonBillableMinutes timeOffMinutes loggedMinutes }\n      totals { expectedMinutes loggedMinutes billableMinutes nonBillableMinutes timeOffMinutes }\n    }\n  }\n": typeof types.MyTimeSummaryDocument,
};
const documents: Documents = {
    "\n  fragment TimesheetEntryFields on TimesheetEntry {\n    id date minutes comment status reviewNote reviewedAt reviewedBy { id firstName lastName }\n  }\n": types.TimesheetEntryFieldsFragmentDoc,
    "\n  fragment TaskFields on TaskRef {\n    id code name kind project { id code name clientName }\n  }\n": types.TaskFieldsFragmentDoc,
    "\n  fragment TimesheetFields on Timesheet {\n    weekStart weekEnd status\n    days { date isWeeklyOff minutes timeOffMinutes }\n    totals { expectedMinutes loggedMinutes billableMinutes nonBillableMinutes timeOffMinutes }\n    rows { canReview task { ...TaskFields } entries { ...TimesheetEntryFields } }\n  }\n": types.TimesheetFieldsFragmentDoc,
    "\n  query MyTimesheet($weekStart: String!) { myTimesheet(weekStart: $weekStart) { ...TimesheetFields } }\n": types.MyTimesheetDocument,
    "\n  query TeamTimesheets($weekStart: String!, $page: Int, $pageSize: Int, $search: String) {\n    teamTimesheets(weekStart: $weekStart, page: $page, pageSize: $pageSize, search: $search) {\n      total page pageSize\n      items {\n        status loggedMinutes expectedMinutes pendingCount\n        employee { id employeeCode firstName lastName }\n      }\n    }\n  }\n": types.TeamTimesheetsDocument,
    "\n  query EmployeeTimesheet($employeeId: ID!, $weekStart: String!) {\n    employeeTimesheet(employeeId: $employeeId, weekStart: $weekStart) { ...TimesheetFields }\n  }\n": types.EmployeeTimesheetDocument,
    "\n  query TimesheetQueue($page: Int, $pageSize: Int) {\n    timesheetQueue(page: $page, pageSize: $pageSize) {\n      total page pageSize\n      items {\n        weekStart totalMinutes\n        employee { id employeeCode firstName lastName }\n        task { ...TaskFields }\n        entries { ...TimesheetEntryFields }\n      }\n    }\n  }\n": types.TimesheetQueueDocument,
    "\n  mutation SaveTimesheetEntries($weekStart: String!, $entries: [TimesheetEntryInput!]!) {\n    saveTimesheetEntries(weekStart: $weekStart, entries: $entries) { ...TimesheetFields }\n  }\n": types.SaveTimesheetEntriesDocument,
    "\n  mutation SubmitTimesheet($weekStart: String!, $dates: [String!]) {\n    submitTimesheet(weekStart: $weekStart, dates: $dates) { ...TimesheetFields }\n  }\n": types.SubmitTimesheetDocument,
    "\n  mutation ReviewTimesheet($employeeId: ID!, $weekStart: String!, $taskId: ID!, $approve: Boolean!, $note: String) {\n    reviewTimesheet(employeeId: $employeeId, weekStart: $weekStart, taskId: $taskId, approve: $approve, note: $note)\n  }\n": types.ReviewTimesheetDocument,
    "\n  query MyTimesheetActivity($weekStart: String!) {\n    myTimesheetActivity(weekStart: $weekStart) {\n      action taskCount days note createdAt actor { id firstName lastName }\n    }\n  }\n": types.MyTimesheetActivityDocument,
    "\n  query MyRejected($page: Int, $pageSize: Int) {\n    myRejectedTimesheets(page: $page, pageSize: $pageSize) {\n      total page pageSize\n      items { weekStart totalMinutes task { ...TaskFields } entries { ...TimesheetEntryFields } }\n    }\n  }\n": types.MyRejectedDocument,
    "\n  query MyPastDue { myPastDueTimesheets { weekStart weekEnd reason loggedMinutes expectedMinutes } }\n": types.MyPastDueDocument,
    "\n  query MyProjectTime($from: String!, $to: String!) {\n    myProjectTime(from: $from, to: $to) {\n      totalMinutes approvedMinutes\n      project { id code name clientName }\n      tasks { minutes task { id code name kind } }\n    }\n  }\n": types.MyProjectTimeDocument,
    "\n  query MyProjectTimesheets($projectId: ID!, $from: String!, $to: String!) {\n    myProjectTimesheets(projectId: $projectId, from: $from, to: $to) {\n      totalMinutes billableMinutes nonBillableMinutes\n      weeks {\n        weekStart weekEnd submittedAt billableMinutes nonBillableMinutes totalMinutes status\n        tasks { minutes task { id code name kind } }\n      }\n    }\n  }\n": types.MyProjectTimesheetsDocument,
    "\n  query MyTimeSummary($from: String!, $to: String!) {\n    myTimeSummary(from: $from, to: $to) {\n      weeks { weekStart expectedMinutes billableMinutes nonBillableMinutes timeOffMinutes loggedMinutes }\n      totals { expectedMinutes loggedMinutes billableMinutes nonBillableMinutes timeOffMinutes }\n    }\n  }\n": types.MyTimeSummaryDocument,
};

/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  fragment TimesheetEntryFields on TimesheetEntry {\n    id date minutes comment status reviewNote reviewedAt reviewedBy { id firstName lastName }\n  }\n"): typeof import('./graphql').TimesheetEntryFieldsFragmentDoc;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  fragment TaskFields on TaskRef {\n    id code name kind project { id code name clientName }\n  }\n"): typeof import('./graphql').TaskFieldsFragmentDoc;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  fragment TimesheetFields on Timesheet {\n    weekStart weekEnd status\n    days { date isWeeklyOff minutes timeOffMinutes }\n    totals { expectedMinutes loggedMinutes billableMinutes nonBillableMinutes timeOffMinutes }\n    rows { canReview task { ...TaskFields } entries { ...TimesheetEntryFields } }\n  }\n"): typeof import('./graphql').TimesheetFieldsFragmentDoc;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query MyTimesheet($weekStart: String!) { myTimesheet(weekStart: $weekStart) { ...TimesheetFields } }\n"): typeof import('./graphql').MyTimesheetDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query TeamTimesheets($weekStart: String!, $page: Int, $pageSize: Int, $search: String) {\n    teamTimesheets(weekStart: $weekStart, page: $page, pageSize: $pageSize, search: $search) {\n      total page pageSize\n      items {\n        status loggedMinutes expectedMinutes pendingCount\n        employee { id employeeCode firstName lastName }\n      }\n    }\n  }\n"): typeof import('./graphql').TeamTimesheetsDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query EmployeeTimesheet($employeeId: ID!, $weekStart: String!) {\n    employeeTimesheet(employeeId: $employeeId, weekStart: $weekStart) { ...TimesheetFields }\n  }\n"): typeof import('./graphql').EmployeeTimesheetDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query TimesheetQueue($page: Int, $pageSize: Int) {\n    timesheetQueue(page: $page, pageSize: $pageSize) {\n      total page pageSize\n      items {\n        weekStart totalMinutes\n        employee { id employeeCode firstName lastName }\n        task { ...TaskFields }\n        entries { ...TimesheetEntryFields }\n      }\n    }\n  }\n"): typeof import('./graphql').TimesheetQueueDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation SaveTimesheetEntries($weekStart: String!, $entries: [TimesheetEntryInput!]!) {\n    saveTimesheetEntries(weekStart: $weekStart, entries: $entries) { ...TimesheetFields }\n  }\n"): typeof import('./graphql').SaveTimesheetEntriesDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation SubmitTimesheet($weekStart: String!, $dates: [String!]) {\n    submitTimesheet(weekStart: $weekStart, dates: $dates) { ...TimesheetFields }\n  }\n"): typeof import('./graphql').SubmitTimesheetDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation ReviewTimesheet($employeeId: ID!, $weekStart: String!, $taskId: ID!, $approve: Boolean!, $note: String) {\n    reviewTimesheet(employeeId: $employeeId, weekStart: $weekStart, taskId: $taskId, approve: $approve, note: $note)\n  }\n"): typeof import('./graphql').ReviewTimesheetDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query MyTimesheetActivity($weekStart: String!) {\n    myTimesheetActivity(weekStart: $weekStart) {\n      action taskCount days note createdAt actor { id firstName lastName }\n    }\n  }\n"): typeof import('./graphql').MyTimesheetActivityDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query MyRejected($page: Int, $pageSize: Int) {\n    myRejectedTimesheets(page: $page, pageSize: $pageSize) {\n      total page pageSize\n      items { weekStart totalMinutes task { ...TaskFields } entries { ...TimesheetEntryFields } }\n    }\n  }\n"): typeof import('./graphql').MyRejectedDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query MyPastDue { myPastDueTimesheets { weekStart weekEnd reason loggedMinutes expectedMinutes } }\n"): typeof import('./graphql').MyPastDueDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query MyProjectTime($from: String!, $to: String!) {\n    myProjectTime(from: $from, to: $to) {\n      totalMinutes approvedMinutes\n      project { id code name clientName }\n      tasks { minutes task { id code name kind } }\n    }\n  }\n"): typeof import('./graphql').MyProjectTimeDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query MyProjectTimesheets($projectId: ID!, $from: String!, $to: String!) {\n    myProjectTimesheets(projectId: $projectId, from: $from, to: $to) {\n      totalMinutes billableMinutes nonBillableMinutes\n      weeks {\n        weekStart weekEnd submittedAt billableMinutes nonBillableMinutes totalMinutes status\n        tasks { minutes task { id code name kind } }\n      }\n    }\n  }\n"): typeof import('./graphql').MyProjectTimesheetsDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query MyTimeSummary($from: String!, $to: String!) {\n    myTimeSummary(from: $from, to: $to) {\n      weeks { weekStart expectedMinutes billableMinutes nonBillableMinutes timeOffMinutes loggedMinutes }\n      totals { expectedMinutes loggedMinutes billableMinutes nonBillableMinutes timeOffMinutes }\n    }\n  }\n"): typeof import('./graphql').MyTimeSummaryDocument;


export function graphql(source: string) {
  return (documents as any)[source] ?? {};
}
