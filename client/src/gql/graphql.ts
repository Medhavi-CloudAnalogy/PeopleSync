/* eslint-disable */
/** Internal type. DO NOT USE DIRECTLY. */
type Exact<T extends { [key: string]: unknown }> = { [K in keyof T]: T[K] };
/** Internal type. DO NOT USE DIRECTLY. */
export type Incremental<T> = T | { [P in keyof T]?: P extends ' $fragmentName' | '__typename' ? T[P] : never };
import type { DocumentTypeDecoration } from '@graphql-typed-document-node/core';
export type AttendanceStatus =
  | 'ABSENT'
  | 'HALF_DAY'
  | 'HOLIDAY'
  | 'ON_LEAVE'
  | 'PRESENT'
  | 'WEEKEND';

export type DirectorySortDirection =
  | 'ASC'
  | 'DESC';

export type DirectorySortField =
  | 'CODE'
  | 'JOINED_AT'
  | 'NAME';

export type EmploymentStatus =
  | 'ACTIVE'
  | 'EXITED'
  | 'ON_NOTICE';

export type EmploymentType =
  | 'CONTRACT'
  | 'FULL_TIME'
  | 'INTERN'
  | 'PART_TIME';

export type EntryStatus =
  | 'APPROVED'
  | 'DRAFT'
  | 'REJECTED'
  | 'SUBMITTED';

export type FeedbackCategory =
  | 'COLLABORATION'
  | 'IMPROVEMENT'
  | 'RECOGNITION'
  | 'STRENGTH';

export type FeedbackVisibility =
  | 'PRIVATE'
  | 'SHARED';

export type GoalApprovalDecision =
  | 'APPROVE'
  | 'REJECT';

export type GoalApprovalStatus =
  | 'APPROVED'
  | 'NOT_REQUIRED'
  | 'PENDING'
  | 'REJECTED';

export type GoalChangeDecision =
  | 'APPROVE'
  | 'REJECT';

export type GoalChangeType =
  | 'DELETE_GOAL'
  | 'DELETE_KEY_RESULT'
  | 'EDIT_GOAL'
  | 'EDIT_KEY_RESULT';

export type GoalDataSource =
  | 'GITHUB'
  | 'JIRA'
  | 'SALESFORCE';

export type GoalKeyResultCreateInput = {
  description?: string | null | undefined;
  dueAt: string;
  name: string;
  priority: GoalPriority;
  scope: GoalScope;
  startsAt: string;
  successMetric: SuccessMetricInput;
};

export type GoalKeyResultUpdateInput = {
  comment?: string | null | undefined;
  completed?: boolean | null | undefined;
  description?: string | null | undefined;
  dueAt?: string | null | undefined;
  name?: string | null | undefined;
  priority?: GoalPriority | null | undefined;
  progress?: number | null | undefined;
  scope?: GoalScope | null | undefined;
  startsAt?: string | null | undefined;
  successMetric?: SuccessMetricInput | null | undefined;
};

export type GoalPriority =
  | 'CRITICAL'
  | 'HIGH'
  | 'LOW'
  | 'MEDIUM';

export type GoalProgressDirection =
  | 'DECREASE_FROM'
  | 'INCREASE_FROM';

export type GoalProgressType =
  | 'CURRENCY'
  | 'NUMBER'
  | 'PERCENTAGE';

export type GoalScope =
  | 'INDIVIDUAL'
  | 'ORGANIZATION';

export type PastDueReason =
  | 'MISSING'
  | 'UNSUBMITTED';

export type PerformanceFeedbackInput = {
  category: FeedbackCategory;
  message: string;
  recipientId: string | number;
  visibility?: FeedbackVisibility | null | undefined;
};

export type PerformanceGoalInput = {
  description?: string | null | undefined;
  dueAt: string;
  employeeId?: string | number | null | undefined;
  keyResults?: Array<string> | null | undefined;
  priority: GoalPriority;
  scope?: GoalScope | null | undefined;
  startsAt: string;
  successMetric?: SuccessMetricInput | null | undefined;
  target: string;
  title: string;
};

export type PerformanceGoalStatus =
  | 'CANCELLED'
  | 'COMPLETED'
  | 'IN_PROGRESS'
  | 'NOT_STARTED';

export type PerformanceGoalUpdateInput = {
  description?: string | null | undefined;
  dueAt?: string | null | undefined;
  keyResults?: Array<string> | null | undefined;
  priority?: GoalPriority | null | undefined;
  startsAt?: string | null | undefined;
  status?: PerformanceGoalStatus | null | undefined;
  successMetric?: SuccessMetricInput | null | undefined;
  target?: string | null | undefined;
  title?: string | null | undefined;
};

export type SuccessMetricInput = {
  autoUpdate: boolean;
  dataSource?: GoalDataSource | null | undefined;
  direction: GoalProgressDirection;
  endValue: number;
  metricName?: string | null | undefined;
  progressType: GoalProgressType;
  startValue: number;
};

export type TaskKind =
  | 'BILLABLE'
  | 'LEARNING'
  | 'NON_BILLABLE';

export type TimesheetAction =
  | 'APPROVED'
  | 'REJECTED'
  | 'SUBMITTED';

export type TimesheetEntryInput = {
  comment?: string | null | undefined;
  date: string;
  minutes: number;
  taskId: string | number;
};

export type TimesheetStatus =
  | 'APPROVED'
  | 'DRAFT'
  | 'EMPTY'
  | 'PARTIALLY_APPROVED'
  | 'REJECTED'
  | 'SUBMITTED';

export type DirectoryPersonFieldsFragment = { id: string, employeeCode: string, firstName: string, lastName: string, fullName: string, designation: string };

export type DirectoryEmployeeFieldsFragment = { id: string, employeeCode: string, firstName: string, lastName: string, fullName: string, workEmail: string, phone: string | null, designation: string, department: string, team: string | null, businessUnit: string | null, costCentre: string | null, location: string, employmentType: EmploymentType, status: EmploymentStatus, joinedAt: string, reportsCount: number, secondaryManager: { id: string, employeeCode: string, firstName: string, lastName: string, fullName: string, designation: string } | null, manager: { id: string, employeeCode: string, firstName: string, lastName: string, fullName: string, designation: string } | null };

export type DirectoryListQueryVariables = Exact<{
  page?: number | null | undefined;
  pageSize?: number | null | undefined;
  search?: string | null | undefined;
  departmentId?: string | number | null | undefined;
  designationId?: string | number | null | undefined;
  locationId?: string | number | null | undefined;
  teamId?: string | number | null | undefined;
  managerId?: string | number | null | undefined;
  businessUnitId?: string | number | null | undefined;
  costCentreId?: string | number | null | undefined;
  status?: EmploymentStatus | null | undefined;
  employmentType?: EmploymentType | null | undefined;
  sortBy?: DirectorySortField | null | undefined;
  sortDir?: DirectorySortDirection | null | undefined;
}>;


export type DirectoryListQuery = { employeeDirectory: { total: number, page: number, pageSize: number, items: Array<{ id: string, employeeCode: string, firstName: string, lastName: string, fullName: string, workEmail: string, phone: string | null, designation: string, department: string, team: string | null, businessUnit: string | null, costCentre: string | null, location: string, employmentType: EmploymentType, status: EmploymentStatus, joinedAt: string, reportsCount: number, secondaryManager: { id: string, employeeCode: string, firstName: string, lastName: string, fullName: string, designation: string } | null, manager: { id: string, employeeCode: string, firstName: string, lastName: string, fullName: string, designation: string } | null }> } };

export type DirectoryCardQueryVariables = Exact<{
  employeeId: string | number;
}>;


export type DirectoryCardQuery = { employeeCard: { id: string, employeeCode: string, firstName: string, lastName: string, fullName: string, workEmail: string, phone: string | null, designation: string, department: string, team: string | null, businessUnit: string | null, costCentre: string | null, location: string, employmentType: EmploymentType, status: EmploymentStatus, joinedAt: string, reportsCount: number, secondaryManager: { id: string, employeeCode: string, firstName: string, lastName: string, fullName: string, designation: string } | null, manager: { id: string, employeeCode: string, firstName: string, lastName: string, fullName: string, designation: string } | null } | null };

export type DirectoryMyManagerQueryVariables = Exact<{ [key: string]: never; }>;


export type DirectoryMyManagerQuery = { myManager: { id: string, employeeCode: string, firstName: string, lastName: string, fullName: string, workEmail: string, phone: string | null, designation: string, department: string, team: string | null, businessUnit: string | null, costCentre: string | null, location: string, employmentType: EmploymentType, status: EmploymentStatus, joinedAt: string, reportsCount: number, secondaryManager: { id: string, employeeCode: string, firstName: string, lastName: string, fullName: string, designation: string } | null, manager: { id: string, employeeCode: string, firstName: string, lastName: string, fullName: string, designation: string } | null } | null };

export type DirectoryReportingChainQueryVariables = Exact<{
  employeeId?: string | number | null | undefined;
}>;


export type DirectoryReportingChainQuery = { reportingChain: Array<{ id: string, employeeCode: string, firstName: string, lastName: string, fullName: string, workEmail: string, phone: string | null, designation: string, department: string, team: string | null, businessUnit: string | null, costCentre: string | null, location: string, employmentType: EmploymentType, status: EmploymentStatus, joinedAt: string, reportsCount: number, secondaryManager: { id: string, employeeCode: string, firstName: string, lastName: string, fullName: string, designation: string } | null, manager: { id: string, employeeCode: string, firstName: string, lastName: string, fullName: string, designation: string } | null }> };

export type DirectoryDirectReportsQueryVariables = Exact<{
  employeeId?: string | number | null | undefined;
  page?: number | null | undefined;
  pageSize?: number | null | undefined;
  search?: string | null | undefined;
}>;


export type DirectoryDirectReportsQuery = { directReports: { total: number, page: number, pageSize: number, items: Array<{ id: string, employeeCode: string, firstName: string, lastName: string, fullName: string, workEmail: string, phone: string | null, designation: string, department: string, team: string | null, businessUnit: string | null, costCentre: string | null, location: string, employmentType: EmploymentType, status: EmploymentStatus, joinedAt: string, reportsCount: number, secondaryManager: { id: string, employeeCode: string, firstName: string, lastName: string, fullName: string, designation: string } | null, manager: { id: string, employeeCode: string, firstName: string, lastName: string, fullName: string, designation: string } | null }> } };

export type DirectoryOrgRootsQueryVariables = Exact<{
  rootId?: string | number | null | undefined;
  departmentId?: string | number | null | undefined;
  locationId?: string | number | null | undefined;
  teamId?: string | number | null | undefined;
}>;


export type DirectoryOrgRootsQuery = { orgTree: Array<{ reportsCount: number, employee: { id: string, employeeCode: string, firstName: string, lastName: string, fullName: string, workEmail: string, phone: string | null, designation: string, department: string, team: string | null, businessUnit: string | null, costCentre: string | null, location: string, employmentType: EmploymentType, status: EmploymentStatus, joinedAt: string, reportsCount: number, secondaryManager: { id: string, employeeCode: string, firstName: string, lastName: string, fullName: string, designation: string } | null, manager: { id: string, employeeCode: string, firstName: string, lastName: string, fullName: string, designation: string } | null }, children: Array<{ reportsCount: number, employee: { id: string, employeeCode: string, firstName: string, lastName: string, fullName: string, workEmail: string, phone: string | null, designation: string, department: string, team: string | null, businessUnit: string | null, costCentre: string | null, location: string, employmentType: EmploymentType, status: EmploymentStatus, joinedAt: string, reportsCount: number, secondaryManager: { id: string, employeeCode: string, firstName: string, lastName: string, fullName: string, designation: string } | null, manager: { id: string, employeeCode: string, firstName: string, lastName: string, fullName: string, designation: string } | null } }> }> };

export type DirectoryOrgChildrenQueryVariables = Exact<{
  rootId?: string | number | null | undefined;
  departmentId?: string | number | null | undefined;
  locationId?: string | number | null | undefined;
  teamId?: string | number | null | undefined;
}>;


export type DirectoryOrgChildrenQuery = { orgTree: Array<{ children: Array<{ reportsCount: number, employee: { id: string, employeeCode: string, firstName: string, lastName: string, fullName: string, workEmail: string, phone: string | null, designation: string, department: string, team: string | null, businessUnit: string | null, costCentre: string | null, location: string, employmentType: EmploymentType, status: EmploymentStatus, joinedAt: string, reportsCount: number, secondaryManager: { id: string, employeeCode: string, firstName: string, lastName: string, fullName: string, designation: string } | null, manager: { id: string, employeeCode: string, firstName: string, lastName: string, fullName: string, designation: string } | null } }> }> };

export type MyTeamSummaryQueryVariables = Exact<{
  month: string;
}>;


export type MyTeamSummaryQuery = { myTeamSummary: { viewerId: string, today: string, month: string, teamName: string | null, departmentName: string, members: Array<{ id: string, employeeCode: string, firstName: string, lastName: string, fullName: string, workEmail: string, phone: string | null, designation: string, department: string, team: string | null, businessUnit: string | null, costCentre: string | null, location: string, employmentType: EmploymentType, status: EmploymentStatus, joinedAt: string, reportsCount: number, manager: { id: string, employeeCode: string, firstName: string, lastName: string, fullName: string, designation: string } | null, secondaryManager: { id: string, employeeCode: string, firstName: string, lastName: string, fullName: string, designation: string } | null }>, attendance: Array<{ employeeId: string, date: string, status: AttendanceStatus, onTime: boolean | null, remoteClockIn: boolean, clockedIn: boolean }>, approvedLeaves: Array<{ employeeId: string, fromDate: string, toDate: string, leaveType: string, isPaid: boolean }>, holidays: Array<{ employeeId: string, date: string, name: string }> } };

export type MyPerformanceGoalsQueryVariables = Exact<{ [key: string]: never; }>;


export type MyPerformanceGoalsQuery = { myGoals: Array<{ id: string, title: string, description: string | null, target: string, priority: GoalPriority, startsAt: string, dueAt: string, status: PerformanceGoalStatus, progress: number, approvalStatus: GoalApprovalStatus, changeRequestPending: boolean, deletionRequested: boolean, scope: GoalScope, employee: { id: string, employeeCode: string, firstName: string, lastName: string } | null, successMetric: { progressType: GoalProgressType, startValue: number, endValue: number, direction: GoalProgressDirection, metricName: string | null, autoUpdate: boolean, dataSource: GoalDataSource | null } | null, keyResults: Array<{ id: string, name: string, position: number, completed: boolean, details: { progress: number, deletionRequested: boolean, description: string | null, scope: GoalScope, priority: GoalPriority, startsAt: string, dueAt: string, successMetric: { progressType: GoalProgressType, startValue: number, endValue: number, direction: GoalProgressDirection, metricName: string | null, autoUpdate: boolean, dataSource: GoalDataSource | null } | null, employee: { id: string, employeeCode: string, firstName: string, lastName: string } | null } }>, history: Array<{ id: string, progress: number, status: PerformanceGoalStatus, comment: string | null, createdAt: string, actor: { id: string, firstName: string, lastName: string } | null }> }> };

export type PerformanceGoalsQueryVariables = Exact<{
  employeeId?: string | number | null | undefined;
}>;


export type PerformanceGoalsQuery = { goals: Array<{ id: string, title: string, description: string | null, target: string, priority: GoalPriority, startsAt: string, dueAt: string, status: PerformanceGoalStatus, progress: number, approvalStatus: GoalApprovalStatus, changeRequestPending: boolean, deletionRequested: boolean, scope: GoalScope, employee: { id: string, employeeCode: string, firstName: string, lastName: string } | null, successMetric: { progressType: GoalProgressType, startValue: number, endValue: number, direction: GoalProgressDirection, metricName: string | null, autoUpdate: boolean, dataSource: GoalDataSource | null } | null, keyResults: Array<{ id: string, name: string, position: number, completed: boolean, details: { progress: number, deletionRequested: boolean, description: string | null, scope: GoalScope, priority: GoalPriority, startsAt: string, dueAt: string, successMetric: { progressType: GoalProgressType, startValue: number, endValue: number, direction: GoalProgressDirection, metricName: string | null, autoUpdate: boolean, dataSource: GoalDataSource | null } | null, employee: { id: string, employeeCode: string, firstName: string, lastName: string } | null } }>, history: Array<{ id: string, progress: number, status: PerformanceGoalStatus, comment: string | null, createdAt: string, actor: { id: string, firstName: string, lastName: string } | null }> }> };

export type PerformanceGoalQueryVariables = Exact<{
  id: string | number;
}>;


export type PerformanceGoalQuery = { goal: { id: string, title: string, description: string | null, target: string, priority: GoalPriority, startsAt: string, dueAt: string, status: PerformanceGoalStatus, progress: number, approvalStatus: GoalApprovalStatus, changeRequestPending: boolean, deletionRequested: boolean, scope: GoalScope, employee: { id: string, employeeCode: string, firstName: string, lastName: string } | null, successMetric: { progressType: GoalProgressType, startValue: number, endValue: number, direction: GoalProgressDirection, metricName: string | null, autoUpdate: boolean, dataSource: GoalDataSource | null } | null, keyResults: Array<{ id: string, name: string, position: number, completed: boolean, details: { progress: number, deletionRequested: boolean, description: string | null, scope: GoalScope, priority: GoalPriority, startsAt: string, dueAt: string, successMetric: { progressType: GoalProgressType, startValue: number, endValue: number, direction: GoalProgressDirection, metricName: string | null, autoUpdate: boolean, dataSource: GoalDataSource | null } | null, employee: { id: string, employeeCode: string, firstName: string, lastName: string } | null } }>, history: Array<{ id: string, progress: number, status: PerformanceGoalStatus, comment: string | null, createdAt: string, actor: { id: string, firstName: string, lastName: string } | null }> } };

export type PendingPerformanceGoalApprovalsQueryVariables = Exact<{ [key: string]: never; }>;


export type PendingPerformanceGoalApprovalsQuery = { pendingGoalApprovals: Array<{ id: string, title: string, description: string | null, target: string, priority: GoalPriority, startsAt: string, dueAt: string, status: PerformanceGoalStatus, progress: number, approvalStatus: GoalApprovalStatus, changeRequestPending: boolean, deletionRequested: boolean, scope: GoalScope, employee: { id: string, employeeCode: string, firstName: string, lastName: string } | null, successMetric: { progressType: GoalProgressType, startValue: number, endValue: number, direction: GoalProgressDirection, metricName: string | null, autoUpdate: boolean, dataSource: GoalDataSource | null } | null, keyResults: Array<{ id: string, name: string, position: number, completed: boolean, details: { progress: number, deletionRequested: boolean, description: string | null, scope: GoalScope, priority: GoalPriority, startsAt: string, dueAt: string, successMetric: { progressType: GoalProgressType, startValue: number, endValue: number, direction: GoalProgressDirection, metricName: string | null, autoUpdate: boolean, dataSource: GoalDataSource | null } | null, employee: { id: string, employeeCode: string, firstName: string, lastName: string } | null } }>, history: Array<{ id: string, progress: number, status: PerformanceGoalStatus, comment: string | null, createdAt: string, actor: { id: string, firstName: string, lastName: string } | null }> }> };

export type PendingGoalChangeRequestsQueryVariables = Exact<{ [key: string]: never; }>;


export type PendingGoalChangeRequestsQuery = { pendingGoalChangeRequests: Array<{ id: string, type: GoalChangeType, keyResultId: string | null, keyResultName: string | null, createdAt: string, requestedChanges: string | null, requester: { id: string, employeeCode: string, firstName: string, lastName: string } | null, goal: { id: string, title: string, description: string | null, target: string, priority: GoalPriority, startsAt: string, dueAt: string, status: PerformanceGoalStatus, progress: number, approvalStatus: GoalApprovalStatus, changeRequestPending: boolean, deletionRequested: boolean, scope: GoalScope, employee: { id: string, employeeCode: string, firstName: string, lastName: string } | null, successMetric: { progressType: GoalProgressType, startValue: number, endValue: number, direction: GoalProgressDirection, metricName: string | null, autoUpdate: boolean, dataSource: GoalDataSource | null } | null, keyResults: Array<{ id: string, name: string, position: number, completed: boolean, details: { progress: number, deletionRequested: boolean, description: string | null, scope: GoalScope, priority: GoalPriority, startsAt: string, dueAt: string, successMetric: { progressType: GoalProgressType, startValue: number, endValue: number, direction: GoalProgressDirection, metricName: string | null, autoUpdate: boolean, dataSource: GoalDataSource | null } | null, employee: { id: string, employeeCode: string, firstName: string, lastName: string } | null } }>, history: Array<{ id: string, progress: number, status: PerformanceGoalStatus, comment: string | null, createdAt: string, actor: { id: string, firstName: string, lastName: string } | null }> } }> };

export type PerformanceFeedbackQueryVariables = Exact<{
  id: string | number;
}>;


export type PerformanceFeedbackQuery = { feedback: { id: string, category: FeedbackCategory, visibility: FeedbackVisibility, message: string, createdAt: string, sender: { id: string, firstName: string, lastName: string }, recipient: { id: string, firstName: string, lastName: string } } };

export type PerformanceFeedbackHistoryQueryVariables = Exact<{
  employeeId?: string | number | null | undefined;
}>;


export type PerformanceFeedbackHistoryQuery = { feedbackHistory: Array<{ id: string, category: FeedbackCategory, visibility: FeedbackVisibility, message: string, createdAt: string, sender: { id: string, firstName: string, lastName: string }, recipient: { id: string, firstName: string, lastName: string } }> };

export type CreatePerformanceGoalMutationVariables = Exact<{
  input: PerformanceGoalInput;
}>;


export type CreatePerformanceGoalMutation = { createGoal: { id: string, title: string, description: string | null, target: string, priority: GoalPriority, startsAt: string, dueAt: string, status: PerformanceGoalStatus, progress: number, approvalStatus: GoalApprovalStatus, changeRequestPending: boolean, deletionRequested: boolean, scope: GoalScope, employee: { id: string, employeeCode: string, firstName: string, lastName: string } | null, successMetric: { progressType: GoalProgressType, startValue: number, endValue: number, direction: GoalProgressDirection, metricName: string | null, autoUpdate: boolean, dataSource: GoalDataSource | null } | null, keyResults: Array<{ id: string, name: string, position: number, completed: boolean, details: { progress: number, deletionRequested: boolean, description: string | null, scope: GoalScope, priority: GoalPriority, startsAt: string, dueAt: string, successMetric: { progressType: GoalProgressType, startValue: number, endValue: number, direction: GoalProgressDirection, metricName: string | null, autoUpdate: boolean, dataSource: GoalDataSource | null } | null, employee: { id: string, employeeCode: string, firstName: string, lastName: string } | null } }>, history: Array<{ id: string, progress: number, status: PerformanceGoalStatus, comment: string | null, createdAt: string, actor: { id: string, firstName: string, lastName: string } | null }> } };

export type UpdatePerformanceGoalKeyResultMutationVariables = Exact<{
  goalId: string | number;
  keyResultId: string | number;
  input: GoalKeyResultUpdateInput;
}>;


export type UpdatePerformanceGoalKeyResultMutation = { updateGoalKeyResult: { id: string, name: string, position: number, completed: boolean, details: { progress: number, deletionRequested: boolean, description: string | null, scope: GoalScope, priority: GoalPriority, startsAt: string, dueAt: string, successMetric: { progressType: GoalProgressType, startValue: number, endValue: number, direction: GoalProgressDirection, metricName: string | null, autoUpdate: boolean, dataSource: GoalDataSource | null } | null, employee: { id: string, employeeCode: string, firstName: string, lastName: string } | null } } };

export type AddPerformanceGoalKeyResultMutationVariables = Exact<{
  goalId: string | number;
  input: GoalKeyResultCreateInput;
}>;


export type AddPerformanceGoalKeyResultMutation = { addGoalKeyResult: boolean };

export type DeletePerformanceGoalKeyResultMutationVariables = Exact<{
  goalId: string | number;
  keyResultId: string | number;
}>;


export type DeletePerformanceGoalKeyResultMutation = { deleteGoalKeyResult: boolean };

export type UpdatePerformanceGoalMutationVariables = Exact<{
  id: string | number;
  input: PerformanceGoalUpdateInput;
}>;


export type UpdatePerformanceGoalMutation = { updateGoal: { id: string } };

export type DeletePerformanceGoalMutationVariables = Exact<{
  id: string | number;
}>;


export type DeletePerformanceGoalMutation = { deleteGoal: boolean };

export type UpdatePerformanceGoalProgressMutationVariables = Exact<{
  id: string | number;
  progress: number;
  comment?: string | null | undefined;
}>;


export type UpdatePerformanceGoalProgressMutation = { updateGoalProgress: { id: string, progress: number } };

export type ReviewPerformanceGoalMutationVariables = Exact<{
  id: string | number;
  decision: GoalApprovalDecision;
  note?: string | null | undefined;
}>;


export type ReviewPerformanceGoalMutation = { reviewGoal: { id: string, progress: number, status: PerformanceGoalStatus, approvalStatus: GoalApprovalStatus } };

export type ReviewGoalChangeRequestMutationVariables = Exact<{
  id: string | number;
  decision: GoalChangeDecision;
  note?: string | null | undefined;
}>;


export type ReviewGoalChangeRequestMutation = { reviewGoalChangeRequest: boolean };

export type CreatePerformanceFeedbackMutationVariables = Exact<{
  input: PerformanceFeedbackInput;
}>;


export type CreatePerformanceFeedbackMutation = { createFeedback: { id: string } };

export type TimesheetEntryFieldsFragment = { id: string, date: string, minutes: number, comment: string | null, status: EntryStatus, reviewNote: string | null, reviewedAt: string | null, reviewedBy: { id: string, firstName: string, lastName: string } | null };

export type TaskFieldsFragment = { id: string, code: string, name: string, kind: TaskKind, project: { id: string, code: string, name: string, clientName: string | null } };

export type TimesheetFieldsFragment = { weekStart: string, weekEnd: string, status: TimesheetStatus, days: Array<{ date: string, isWeeklyOff: boolean, minutes: number, timeOffMinutes: number }>, totals: { expectedMinutes: number, loggedMinutes: number, billableMinutes: number, nonBillableMinutes: number, timeOffMinutes: number }, rows: Array<{ canReview: boolean, task: { id: string, code: string, name: string, kind: TaskKind, project: { id: string, code: string, name: string, clientName: string | null } }, entries: Array<{ id: string, date: string, minutes: number, comment: string | null, status: EntryStatus, reviewNote: string | null, reviewedAt: string | null, reviewedBy: { id: string, firstName: string, lastName: string } | null }> }> };

export type MyTimesheetQueryVariables = Exact<{
  weekStart: string;
}>;


export type MyTimesheetQuery = { myTimesheet: { weekStart: string, weekEnd: string, status: TimesheetStatus, days: Array<{ date: string, isWeeklyOff: boolean, minutes: number, timeOffMinutes: number }>, totals: { expectedMinutes: number, loggedMinutes: number, billableMinutes: number, nonBillableMinutes: number, timeOffMinutes: number }, rows: Array<{ canReview: boolean, task: { id: string, code: string, name: string, kind: TaskKind, project: { id: string, code: string, name: string, clientName: string | null } }, entries: Array<{ id: string, date: string, minutes: number, comment: string | null, status: EntryStatus, reviewNote: string | null, reviewedAt: string | null, reviewedBy: { id: string, firstName: string, lastName: string } | null }> }> } };

export type TeamTimesheetsQueryVariables = Exact<{
  weekStart: string;
  page?: number | null | undefined;
  pageSize?: number | null | undefined;
  search?: string | null | undefined;
}>;


export type TeamTimesheetsQuery = { teamTimesheets: { total: number, page: number, pageSize: number, items: Array<{ status: TimesheetStatus, loggedMinutes: number, expectedMinutes: number, pendingCount: number, employee: { id: string, employeeCode: string, firstName: string, lastName: string } }> } };

export type EmployeeTimesheetQueryVariables = Exact<{
  employeeId: string | number;
  weekStart: string;
}>;


export type EmployeeTimesheetQuery = { employeeTimesheet: { weekStart: string, weekEnd: string, status: TimesheetStatus, days: Array<{ date: string, isWeeklyOff: boolean, minutes: number, timeOffMinutes: number }>, totals: { expectedMinutes: number, loggedMinutes: number, billableMinutes: number, nonBillableMinutes: number, timeOffMinutes: number }, rows: Array<{ canReview: boolean, task: { id: string, code: string, name: string, kind: TaskKind, project: { id: string, code: string, name: string, clientName: string | null } }, entries: Array<{ id: string, date: string, minutes: number, comment: string | null, status: EntryStatus, reviewNote: string | null, reviewedAt: string | null, reviewedBy: { id: string, firstName: string, lastName: string } | null }> }> } };

export type TimesheetQueueQueryVariables = Exact<{
  page?: number | null | undefined;
  pageSize?: number | null | undefined;
}>;


export type TimesheetQueueQuery = { timesheetQueue: { total: number, page: number, pageSize: number, items: Array<{ weekStart: string, totalMinutes: number, employee: { id: string, employeeCode: string, firstName: string, lastName: string }, task: { id: string, code: string, name: string, kind: TaskKind, project: { id: string, code: string, name: string, clientName: string | null } }, entries: Array<{ id: string, date: string, minutes: number, comment: string | null, status: EntryStatus, reviewNote: string | null, reviewedAt: string | null, reviewedBy: { id: string, firstName: string, lastName: string } | null }> }> } };

export type SaveTimesheetEntriesMutationVariables = Exact<{
  weekStart: string;
  entries: Array<TimesheetEntryInput> | TimesheetEntryInput;
}>;


export type SaveTimesheetEntriesMutation = { saveTimesheetEntries: { weekStart: string, weekEnd: string, status: TimesheetStatus, days: Array<{ date: string, isWeeklyOff: boolean, minutes: number, timeOffMinutes: number }>, totals: { expectedMinutes: number, loggedMinutes: number, billableMinutes: number, nonBillableMinutes: number, timeOffMinutes: number }, rows: Array<{ canReview: boolean, task: { id: string, code: string, name: string, kind: TaskKind, project: { id: string, code: string, name: string, clientName: string | null } }, entries: Array<{ id: string, date: string, minutes: number, comment: string | null, status: EntryStatus, reviewNote: string | null, reviewedAt: string | null, reviewedBy: { id: string, firstName: string, lastName: string } | null }> }> } };

export type SubmitTimesheetMutationVariables = Exact<{
  weekStart: string;
  dates?: Array<string> | string | null | undefined;
}>;


export type SubmitTimesheetMutation = { submitTimesheet: { weekStart: string, weekEnd: string, status: TimesheetStatus, days: Array<{ date: string, isWeeklyOff: boolean, minutes: number, timeOffMinutes: number }>, totals: { expectedMinutes: number, loggedMinutes: number, billableMinutes: number, nonBillableMinutes: number, timeOffMinutes: number }, rows: Array<{ canReview: boolean, task: { id: string, code: string, name: string, kind: TaskKind, project: { id: string, code: string, name: string, clientName: string | null } }, entries: Array<{ id: string, date: string, minutes: number, comment: string | null, status: EntryStatus, reviewNote: string | null, reviewedAt: string | null, reviewedBy: { id: string, firstName: string, lastName: string } | null }> }> } };

export type ReviewTimesheetMutationVariables = Exact<{
  employeeId: string | number;
  weekStart: string;
  taskId: string | number;
  approve: boolean;
  note?: string | null | undefined;
}>;


export type ReviewTimesheetMutation = { reviewTimesheet: number };

export type MyTimesheetActivityQueryVariables = Exact<{
  weekStart: string;
}>;


export type MyTimesheetActivityQuery = { myTimesheetActivity: Array<{ action: TimesheetAction, taskCount: number, days: number, note: string | null, createdAt: string, actor: { id: string, firstName: string, lastName: string } }> };

export type MyRejectedQueryVariables = Exact<{
  page?: number | null | undefined;
  pageSize?: number | null | undefined;
}>;


export type MyRejectedQuery = { myRejectedTimesheets: { total: number, page: number, pageSize: number, items: Array<{ weekStart: string, totalMinutes: number, task: { id: string, code: string, name: string, kind: TaskKind, project: { id: string, code: string, name: string, clientName: string | null } }, entries: Array<{ id: string, date: string, minutes: number, comment: string | null, status: EntryStatus, reviewNote: string | null, reviewedAt: string | null, reviewedBy: { id: string, firstName: string, lastName: string } | null }> }> } };

export type MyPastDueQueryVariables = Exact<{ [key: string]: never; }>;


export type MyPastDueQuery = { myPastDueTimesheets: Array<{ weekStart: string, weekEnd: string, reason: PastDueReason, loggedMinutes: number, expectedMinutes: number }> };

export type MyProjectTimeQueryVariables = Exact<{
  from: string;
  to: string;
}>;


export type MyProjectTimeQuery = { myProjectTime: Array<{ totalMinutes: number, approvedMinutes: number, project: { id: string, code: string, name: string, clientName: string | null }, tasks: Array<{ minutes: number, task: { id: string, code: string, name: string, kind: TaskKind } }> }> };

export type MyProjectTimesheetsQueryVariables = Exact<{
  projectId: string | number;
  from: string;
  to: string;
}>;


export type MyProjectTimesheetsQuery = { myProjectTimesheets: { totalMinutes: number, billableMinutes: number, nonBillableMinutes: number, weeks: Array<{ weekStart: string, weekEnd: string, submittedAt: string | null, billableMinutes: number, nonBillableMinutes: number, totalMinutes: number, status: TimesheetStatus, tasks: Array<{ minutes: number, task: { id: string, code: string, name: string, kind: TaskKind } }> }> } };

export type MyTimeSummaryQueryVariables = Exact<{
  from: string;
  to: string;
}>;


export type MyTimeSummaryQuery = { myTimeSummary: { weeks: Array<{ weekStart: string, expectedMinutes: number, billableMinutes: number, nonBillableMinutes: number, timeOffMinutes: number, loggedMinutes: number }>, totals: { expectedMinutes: number, loggedMinutes: number, billableMinutes: number, nonBillableMinutes: number, timeOffMinutes: number } } };

export class TypedDocumentString<TResult, TVariables>
  extends String
  implements DocumentTypeDecoration<TResult, TVariables>
{
  __apiType?: NonNullable<DocumentTypeDecoration<TResult, TVariables>['__apiType']>;
  private value: string;
  public __meta__?: Record<string, any> | undefined;

  constructor(value: string, __meta__?: Record<string, any> | undefined) {
    super(value);
    this.value = value;
    this.__meta__ = __meta__;
  }

  override toString(): string & DocumentTypeDecoration<TResult, TVariables> {
    return this.value;
  }
}
export const DirectoryPersonFieldsFragmentDoc = new TypedDocumentString(`
    fragment DirectoryPersonFields on DirectoryPerson {
  id
  employeeCode
  firstName
  lastName
  fullName
  designation
}
    `, {"fragmentName":"DirectoryPersonFields"}) as unknown as TypedDocumentString<DirectoryPersonFieldsFragment, unknown>;
export const DirectoryEmployeeFieldsFragmentDoc = new TypedDocumentString(`
    fragment DirectoryEmployeeFields on DirectoryEmployee {
  id
  employeeCode
  firstName
  lastName
  fullName
  workEmail
  phone
  designation
  department
  team
  businessUnit
  costCentre
  location
  employmentType
  status
  joinedAt
  reportsCount
  secondaryManager {
    ...DirectoryPersonFields
  }
  manager {
    ...DirectoryPersonFields
  }
}
    fragment DirectoryPersonFields on DirectoryPerson {
  id
  employeeCode
  firstName
  lastName
  fullName
  designation
}`, {"fragmentName":"DirectoryEmployeeFields"}) as unknown as TypedDocumentString<DirectoryEmployeeFieldsFragment, unknown>;
export const TaskFieldsFragmentDoc = new TypedDocumentString(`
    fragment TaskFields on TaskRef {
  id
  code
  name
  kind
  project {
    id
    code
    name
    clientName
  }
}
    `, {"fragmentName":"TaskFields"}) as unknown as TypedDocumentString<TaskFieldsFragment, unknown>;
export const TimesheetEntryFieldsFragmentDoc = new TypedDocumentString(`
    fragment TimesheetEntryFields on TimesheetEntry {
  id
  date
  minutes
  comment
  status
  reviewNote
  reviewedAt
  reviewedBy {
    id
    firstName
    lastName
  }
}
    `, {"fragmentName":"TimesheetEntryFields"}) as unknown as TypedDocumentString<TimesheetEntryFieldsFragment, unknown>;
export const TimesheetFieldsFragmentDoc = new TypedDocumentString(`
    fragment TimesheetFields on Timesheet {
  weekStart
  weekEnd
  status
  days {
    date
    isWeeklyOff
    minutes
    timeOffMinutes
  }
  totals {
    expectedMinutes
    loggedMinutes
    billableMinutes
    nonBillableMinutes
    timeOffMinutes
  }
  rows {
    canReview
    task {
      ...TaskFields
    }
    entries {
      ...TimesheetEntryFields
    }
  }
}
    fragment TimesheetEntryFields on TimesheetEntry {
  id
  date
  minutes
  comment
  status
  reviewNote
  reviewedAt
  reviewedBy {
    id
    firstName
    lastName
  }
}
fragment TaskFields on TaskRef {
  id
  code
  name
  kind
  project {
    id
    code
    name
    clientName
  }
}`, {"fragmentName":"TimesheetFields"}) as unknown as TypedDocumentString<TimesheetFieldsFragment, unknown>;
export const DirectoryListDocument = new TypedDocumentString(`
    query DirectoryList($page: Int, $pageSize: Int, $search: String, $departmentId: ID, $designationId: ID, $locationId: ID, $teamId: ID, $managerId: ID, $businessUnitId: ID, $costCentreId: ID, $status: EmploymentStatus, $employmentType: EmploymentType, $sortBy: DirectorySortField, $sortDir: DirectorySortDirection) {
  employeeDirectory(
    page: $page
    pageSize: $pageSize
    search: $search
    departmentId: $departmentId
    designationId: $designationId
    locationId: $locationId
    teamId: $teamId
    managerId: $managerId
    businessUnitId: $businessUnitId
    costCentreId: $costCentreId
    status: $status
    employmentType: $employmentType
    sortBy: $sortBy
    sortDir: $sortDir
  ) {
    total
    page
    pageSize
    items {
      ...DirectoryEmployeeFields
    }
  }
}
    fragment DirectoryPersonFields on DirectoryPerson {
  id
  employeeCode
  firstName
  lastName
  fullName
  designation
}
fragment DirectoryEmployeeFields on DirectoryEmployee {
  id
  employeeCode
  firstName
  lastName
  fullName
  workEmail
  phone
  designation
  department
  team
  businessUnit
  costCentre
  location
  employmentType
  status
  joinedAt
  reportsCount
  secondaryManager {
    ...DirectoryPersonFields
  }
  manager {
    ...DirectoryPersonFields
  }
}`) as unknown as TypedDocumentString<DirectoryListQuery, DirectoryListQueryVariables>;
export const DirectoryCardDocument = new TypedDocumentString(`
    query DirectoryCard($employeeId: ID!) {
  employeeCard(employeeId: $employeeId) {
    ...DirectoryEmployeeFields
  }
}
    fragment DirectoryPersonFields on DirectoryPerson {
  id
  employeeCode
  firstName
  lastName
  fullName
  designation
}
fragment DirectoryEmployeeFields on DirectoryEmployee {
  id
  employeeCode
  firstName
  lastName
  fullName
  workEmail
  phone
  designation
  department
  team
  businessUnit
  costCentre
  location
  employmentType
  status
  joinedAt
  reportsCount
  secondaryManager {
    ...DirectoryPersonFields
  }
  manager {
    ...DirectoryPersonFields
  }
}`) as unknown as TypedDocumentString<DirectoryCardQuery, DirectoryCardQueryVariables>;
export const DirectoryMyManagerDocument = new TypedDocumentString(`
    query DirectoryMyManager {
  myManager {
    ...DirectoryEmployeeFields
  }
}
    fragment DirectoryPersonFields on DirectoryPerson {
  id
  employeeCode
  firstName
  lastName
  fullName
  designation
}
fragment DirectoryEmployeeFields on DirectoryEmployee {
  id
  employeeCode
  firstName
  lastName
  fullName
  workEmail
  phone
  designation
  department
  team
  businessUnit
  costCentre
  location
  employmentType
  status
  joinedAt
  reportsCount
  secondaryManager {
    ...DirectoryPersonFields
  }
  manager {
    ...DirectoryPersonFields
  }
}`) as unknown as TypedDocumentString<DirectoryMyManagerQuery, DirectoryMyManagerQueryVariables>;
export const DirectoryReportingChainDocument = new TypedDocumentString(`
    query DirectoryReportingChain($employeeId: ID) {
  reportingChain(employeeId: $employeeId) {
    ...DirectoryEmployeeFields
  }
}
    fragment DirectoryPersonFields on DirectoryPerson {
  id
  employeeCode
  firstName
  lastName
  fullName
  designation
}
fragment DirectoryEmployeeFields on DirectoryEmployee {
  id
  employeeCode
  firstName
  lastName
  fullName
  workEmail
  phone
  designation
  department
  team
  businessUnit
  costCentre
  location
  employmentType
  status
  joinedAt
  reportsCount
  secondaryManager {
    ...DirectoryPersonFields
  }
  manager {
    ...DirectoryPersonFields
  }
}`) as unknown as TypedDocumentString<DirectoryReportingChainQuery, DirectoryReportingChainQueryVariables>;
export const DirectoryDirectReportsDocument = new TypedDocumentString(`
    query DirectoryDirectReports($employeeId: ID, $page: Int, $pageSize: Int, $search: String) {
  directReports(
    employeeId: $employeeId
    page: $page
    pageSize: $pageSize
    search: $search
  ) {
    total
    page
    pageSize
    items {
      ...DirectoryEmployeeFields
    }
  }
}
    fragment DirectoryPersonFields on DirectoryPerson {
  id
  employeeCode
  firstName
  lastName
  fullName
  designation
}
fragment DirectoryEmployeeFields on DirectoryEmployee {
  id
  employeeCode
  firstName
  lastName
  fullName
  workEmail
  phone
  designation
  department
  team
  businessUnit
  costCentre
  location
  employmentType
  status
  joinedAt
  reportsCount
  secondaryManager {
    ...DirectoryPersonFields
  }
  manager {
    ...DirectoryPersonFields
  }
}`) as unknown as TypedDocumentString<DirectoryDirectReportsQuery, DirectoryDirectReportsQueryVariables>;
export const DirectoryOrgRootsDocument = new TypedDocumentString(`
    query DirectoryOrgRoots($rootId: ID, $departmentId: ID, $locationId: ID, $teamId: ID) {
  orgTree(
    depth: 1
    rootId: $rootId
    departmentId: $departmentId
    locationId: $locationId
    teamId: $teamId
  ) {
    reportsCount
    employee {
      ...DirectoryEmployeeFields
    }
    children {
      reportsCount
      employee {
        ...DirectoryEmployeeFields
      }
    }
  }
}
    fragment DirectoryPersonFields on DirectoryPerson {
  id
  employeeCode
  firstName
  lastName
  fullName
  designation
}
fragment DirectoryEmployeeFields on DirectoryEmployee {
  id
  employeeCode
  firstName
  lastName
  fullName
  workEmail
  phone
  designation
  department
  team
  businessUnit
  costCentre
  location
  employmentType
  status
  joinedAt
  reportsCount
  secondaryManager {
    ...DirectoryPersonFields
  }
  manager {
    ...DirectoryPersonFields
  }
}`) as unknown as TypedDocumentString<DirectoryOrgRootsQuery, DirectoryOrgRootsQueryVariables>;
export const DirectoryOrgChildrenDocument = new TypedDocumentString(`
    query DirectoryOrgChildren($rootId: ID, $departmentId: ID, $locationId: ID, $teamId: ID) {
  orgTree(
    rootId: $rootId
    depth: 1
    departmentId: $departmentId
    locationId: $locationId
    teamId: $teamId
  ) {
    children {
      reportsCount
      employee {
        ...DirectoryEmployeeFields
      }
    }
  }
}
    fragment DirectoryPersonFields on DirectoryPerson {
  id
  employeeCode
  firstName
  lastName
  fullName
  designation
}
fragment DirectoryEmployeeFields on DirectoryEmployee {
  id
  employeeCode
  firstName
  lastName
  fullName
  workEmail
  phone
  designation
  department
  team
  businessUnit
  costCentre
  location
  employmentType
  status
  joinedAt
  reportsCount
  secondaryManager {
    ...DirectoryPersonFields
  }
  manager {
    ...DirectoryPersonFields
  }
}`) as unknown as TypedDocumentString<DirectoryOrgChildrenQuery, DirectoryOrgChildrenQueryVariables>;
export const MyTeamSummaryDocument = new TypedDocumentString(`
    query MyTeamSummary($month: String!) {
  myTeamSummary(month: $month) {
    viewerId
    today
    month
    teamName
    departmentName
    members {
      id
      employeeCode
      firstName
      lastName
      fullName
      workEmail
      phone
      designation
      department
      team
      businessUnit
      costCentre
      location
      employmentType
      status
      joinedAt
      reportsCount
      manager {
        id
        employeeCode
        firstName
        lastName
        fullName
        designation
      }
      secondaryManager {
        id
        employeeCode
        firstName
        lastName
        fullName
        designation
      }
    }
    attendance {
      employeeId
      date
      status
      onTime
      remoteClockIn
      clockedIn
    }
    approvedLeaves {
      employeeId
      fromDate
      toDate
      leaveType
      isPaid
    }
    holidays {
      employeeId
      date
      name
    }
  }
}
    `) as unknown as TypedDocumentString<MyTeamSummaryQuery, MyTeamSummaryQueryVariables>;
export const MyPerformanceGoalsDocument = new TypedDocumentString(`
    query MyPerformanceGoals {
  myGoals {
    id
    title
    description
    target
    priority
    startsAt
    dueAt
    status
    progress
    approvalStatus
    changeRequestPending
    deletionRequested
    scope
    employee {
      id
      employeeCode
      firstName
      lastName
    }
    successMetric {
      progressType
      startValue
      endValue
      direction
      metricName
      autoUpdate
      dataSource
    }
    keyResults {
      id
      name
      position
      completed
      details {
        progress
        deletionRequested
        description
        scope
        priority
        startsAt
        dueAt
        successMetric {
          progressType
          startValue
          endValue
          direction
          metricName
          autoUpdate
          dataSource
        }
        employee {
          id
          employeeCode
          firstName
          lastName
        }
      }
    }
    history {
      id
      progress
      status
      comment
      createdAt
      actor {
        id
        firstName
        lastName
      }
    }
  }
}
    `) as unknown as TypedDocumentString<MyPerformanceGoalsQuery, MyPerformanceGoalsQueryVariables>;
export const PerformanceGoalsDocument = new TypedDocumentString(`
    query PerformanceGoals($employeeId: ID) {
  goals(employeeId: $employeeId) {
    id
    title
    description
    target
    priority
    startsAt
    dueAt
    status
    progress
    approvalStatus
    changeRequestPending
    deletionRequested
    scope
    employee {
      id
      employeeCode
      firstName
      lastName
    }
    successMetric {
      progressType
      startValue
      endValue
      direction
      metricName
      autoUpdate
      dataSource
    }
    keyResults {
      id
      name
      position
      completed
      details {
        progress
        deletionRequested
        description
        scope
        priority
        startsAt
        dueAt
        successMetric {
          progressType
          startValue
          endValue
          direction
          metricName
          autoUpdate
          dataSource
        }
        employee {
          id
          employeeCode
          firstName
          lastName
        }
      }
    }
    history {
      id
      progress
      status
      comment
      createdAt
      actor {
        id
        firstName
        lastName
      }
    }
  }
}
    `) as unknown as TypedDocumentString<PerformanceGoalsQuery, PerformanceGoalsQueryVariables>;
export const PerformanceGoalDocument = new TypedDocumentString(`
    query PerformanceGoal($id: ID!) {
  goal(id: $id) {
    id
    title
    description
    target
    priority
    startsAt
    dueAt
    status
    progress
    approvalStatus
    changeRequestPending
    deletionRequested
    scope
    employee {
      id
      employeeCode
      firstName
      lastName
    }
    successMetric {
      progressType
      startValue
      endValue
      direction
      metricName
      autoUpdate
      dataSource
    }
    keyResults {
      id
      name
      position
      completed
      details {
        progress
        deletionRequested
        description
        scope
        priority
        startsAt
        dueAt
        successMetric {
          progressType
          startValue
          endValue
          direction
          metricName
          autoUpdate
          dataSource
        }
        employee {
          id
          employeeCode
          firstName
          lastName
        }
      }
    }
    history {
      id
      progress
      status
      comment
      createdAt
      actor {
        id
        firstName
        lastName
      }
    }
  }
}
    `) as unknown as TypedDocumentString<PerformanceGoalQuery, PerformanceGoalQueryVariables>;
export const PendingPerformanceGoalApprovalsDocument = new TypedDocumentString(`
    query PendingPerformanceGoalApprovals {
  pendingGoalApprovals {
    id
    title
    description
    target
    priority
    startsAt
    dueAt
    status
    progress
    approvalStatus
    changeRequestPending
    deletionRequested
    scope
    employee {
      id
      employeeCode
      firstName
      lastName
    }
    successMetric {
      progressType
      startValue
      endValue
      direction
      metricName
      autoUpdate
      dataSource
    }
    keyResults {
      id
      name
      position
      completed
      details {
        progress
        deletionRequested
        description
        scope
        priority
        startsAt
        dueAt
        successMetric {
          progressType
          startValue
          endValue
          direction
          metricName
          autoUpdate
          dataSource
        }
        employee {
          id
          employeeCode
          firstName
          lastName
        }
      }
    }
    history {
      id
      progress
      status
      comment
      createdAt
      actor {
        id
        firstName
        lastName
      }
    }
  }
}
    `) as unknown as TypedDocumentString<PendingPerformanceGoalApprovalsQuery, PendingPerformanceGoalApprovalsQueryVariables>;
export const PendingGoalChangeRequestsDocument = new TypedDocumentString(`
    query PendingGoalChangeRequests {
  pendingGoalChangeRequests {
    id
    type
    keyResultId
    keyResultName
    requester {
      id
      employeeCode
      firstName
      lastName
    }
    createdAt
    requestedChanges
    goal {
      id
      title
      description
      target
      priority
      startsAt
      dueAt
      status
      progress
      approvalStatus
      changeRequestPending
      deletionRequested
      scope
      employee {
        id
        employeeCode
        firstName
        lastName
      }
      successMetric {
        progressType
        startValue
        endValue
        direction
        metricName
        autoUpdate
        dataSource
      }
      keyResults {
        id
        name
        position
        completed
        details {
          progress
          deletionRequested
          description
          scope
          priority
          startsAt
          dueAt
          successMetric {
            progressType
            startValue
            endValue
            direction
            metricName
            autoUpdate
            dataSource
          }
          employee {
            id
            employeeCode
            firstName
            lastName
          }
        }
      }
      history {
        id
        progress
        status
        comment
        createdAt
        actor {
          id
          firstName
          lastName
        }
      }
    }
  }
}
    `) as unknown as TypedDocumentString<PendingGoalChangeRequestsQuery, PendingGoalChangeRequestsQueryVariables>;
export const PerformanceFeedbackDocument = new TypedDocumentString(`
    query PerformanceFeedback($id: ID!) {
  feedback(id: $id) {
    id
    category
    visibility
    message
    createdAt
    sender {
      id
      firstName
      lastName
    }
    recipient {
      id
      firstName
      lastName
    }
  }
}
    `) as unknown as TypedDocumentString<PerformanceFeedbackQuery, PerformanceFeedbackQueryVariables>;
export const PerformanceFeedbackHistoryDocument = new TypedDocumentString(`
    query PerformanceFeedbackHistory($employeeId: ID) {
  feedbackHistory(employeeId: $employeeId) {
    id
    category
    visibility
    message
    createdAt
    sender {
      id
      firstName
      lastName
    }
    recipient {
      id
      firstName
      lastName
    }
  }
}
    `) as unknown as TypedDocumentString<PerformanceFeedbackHistoryQuery, PerformanceFeedbackHistoryQueryVariables>;
export const CreatePerformanceGoalDocument = new TypedDocumentString(`
    mutation CreatePerformanceGoal($input: PerformanceGoalInput!) {
  createGoal(input: $input) {
    id
    title
    description
    target
    priority
    startsAt
    dueAt
    status
    progress
    approvalStatus
    changeRequestPending
    deletionRequested
    scope
    employee {
      id
      employeeCode
      firstName
      lastName
    }
    successMetric {
      progressType
      startValue
      endValue
      direction
      metricName
      autoUpdate
      dataSource
    }
    keyResults {
      id
      name
      position
      completed
      details {
        progress
        deletionRequested
        description
        scope
        priority
        startsAt
        dueAt
        successMetric {
          progressType
          startValue
          endValue
          direction
          metricName
          autoUpdate
          dataSource
        }
        employee {
          id
          employeeCode
          firstName
          lastName
        }
      }
    }
    history {
      id
      progress
      status
      comment
      createdAt
      actor {
        id
        firstName
        lastName
      }
    }
  }
}
    `) as unknown as TypedDocumentString<CreatePerformanceGoalMutation, CreatePerformanceGoalMutationVariables>;
export const UpdatePerformanceGoalKeyResultDocument = new TypedDocumentString(`
    mutation UpdatePerformanceGoalKeyResult($goalId: ID!, $keyResultId: ID!, $input: GoalKeyResultUpdateInput!) {
  updateGoalKeyResult(goalId: $goalId, keyResultId: $keyResultId, input: $input) {
    id
    name
    position
    completed
    details {
      progress
      deletionRequested
      description
      scope
      priority
      startsAt
      dueAt
      successMetric {
        progressType
        startValue
        endValue
        direction
        metricName
        autoUpdate
        dataSource
      }
      employee {
        id
        employeeCode
        firstName
        lastName
      }
    }
  }
}
    `) as unknown as TypedDocumentString<UpdatePerformanceGoalKeyResultMutation, UpdatePerformanceGoalKeyResultMutationVariables>;
export const AddPerformanceGoalKeyResultDocument = new TypedDocumentString(`
    mutation AddPerformanceGoalKeyResult($goalId: ID!, $input: GoalKeyResultCreateInput!) {
  addGoalKeyResult(goalId: $goalId, input: $input)
}
    `) as unknown as TypedDocumentString<AddPerformanceGoalKeyResultMutation, AddPerformanceGoalKeyResultMutationVariables>;
export const DeletePerformanceGoalKeyResultDocument = new TypedDocumentString(`
    mutation DeletePerformanceGoalKeyResult($goalId: ID!, $keyResultId: ID!) {
  deleteGoalKeyResult(goalId: $goalId, keyResultId: $keyResultId)
}
    `) as unknown as TypedDocumentString<DeletePerformanceGoalKeyResultMutation, DeletePerformanceGoalKeyResultMutationVariables>;
export const UpdatePerformanceGoalDocument = new TypedDocumentString(`
    mutation UpdatePerformanceGoal($id: ID!, $input: PerformanceGoalUpdateInput!) {
  updateGoal(id: $id, input: $input) {
    id
  }
}
    `) as unknown as TypedDocumentString<UpdatePerformanceGoalMutation, UpdatePerformanceGoalMutationVariables>;
export const DeletePerformanceGoalDocument = new TypedDocumentString(`
    mutation DeletePerformanceGoal($id: ID!) {
  deleteGoal(id: $id)
}
    `) as unknown as TypedDocumentString<DeletePerformanceGoalMutation, DeletePerformanceGoalMutationVariables>;
export const UpdatePerformanceGoalProgressDocument = new TypedDocumentString(`
    mutation UpdatePerformanceGoalProgress($id: ID!, $progress: Int!, $comment: String) {
  updateGoalProgress(id: $id, progress: $progress, comment: $comment) {
    id
    progress
  }
}
    `) as unknown as TypedDocumentString<UpdatePerformanceGoalProgressMutation, UpdatePerformanceGoalProgressMutationVariables>;
export const ReviewPerformanceGoalDocument = new TypedDocumentString(`
    mutation ReviewPerformanceGoal($id: ID!, $decision: GoalApprovalDecision!, $note: String) {
  reviewGoal(id: $id, decision: $decision, note: $note) {
    id
    progress
    status
    approvalStatus
  }
}
    `) as unknown as TypedDocumentString<ReviewPerformanceGoalMutation, ReviewPerformanceGoalMutationVariables>;
export const ReviewGoalChangeRequestDocument = new TypedDocumentString(`
    mutation ReviewGoalChangeRequest($id: ID!, $decision: GoalChangeDecision!, $note: String) {
  reviewGoalChangeRequest(id: $id, decision: $decision, note: $note)
}
    `) as unknown as TypedDocumentString<ReviewGoalChangeRequestMutation, ReviewGoalChangeRequestMutationVariables>;
export const CreatePerformanceFeedbackDocument = new TypedDocumentString(`
    mutation CreatePerformanceFeedback($input: PerformanceFeedbackInput!) {
  createFeedback(input: $input) {
    id
  }
}
    `) as unknown as TypedDocumentString<CreatePerformanceFeedbackMutation, CreatePerformanceFeedbackMutationVariables>;
export const MyTimesheetDocument = new TypedDocumentString(`
    query MyTimesheet($weekStart: String!) {
  myTimesheet(weekStart: $weekStart) {
    ...TimesheetFields
  }
}
    fragment TimesheetEntryFields on TimesheetEntry {
  id
  date
  minutes
  comment
  status
  reviewNote
  reviewedAt
  reviewedBy {
    id
    firstName
    lastName
  }
}
fragment TaskFields on TaskRef {
  id
  code
  name
  kind
  project {
    id
    code
    name
    clientName
  }
}
fragment TimesheetFields on Timesheet {
  weekStart
  weekEnd
  status
  days {
    date
    isWeeklyOff
    minutes
    timeOffMinutes
  }
  totals {
    expectedMinutes
    loggedMinutes
    billableMinutes
    nonBillableMinutes
    timeOffMinutes
  }
  rows {
    canReview
    task {
      ...TaskFields
    }
    entries {
      ...TimesheetEntryFields
    }
  }
}`) as unknown as TypedDocumentString<MyTimesheetQuery, MyTimesheetQueryVariables>;
export const TeamTimesheetsDocument = new TypedDocumentString(`
    query TeamTimesheets($weekStart: String!, $page: Int, $pageSize: Int, $search: String) {
  teamTimesheets(
    weekStart: $weekStart
    page: $page
    pageSize: $pageSize
    search: $search
  ) {
    total
    page
    pageSize
    items {
      status
      loggedMinutes
      expectedMinutes
      pendingCount
      employee {
        id
        employeeCode
        firstName
        lastName
      }
    }
  }
}
    `) as unknown as TypedDocumentString<TeamTimesheetsQuery, TeamTimesheetsQueryVariables>;
export const EmployeeTimesheetDocument = new TypedDocumentString(`
    query EmployeeTimesheet($employeeId: ID!, $weekStart: String!) {
  employeeTimesheet(employeeId: $employeeId, weekStart: $weekStart) {
    ...TimesheetFields
  }
}
    fragment TimesheetEntryFields on TimesheetEntry {
  id
  date
  minutes
  comment
  status
  reviewNote
  reviewedAt
  reviewedBy {
    id
    firstName
    lastName
  }
}
fragment TaskFields on TaskRef {
  id
  code
  name
  kind
  project {
    id
    code
    name
    clientName
  }
}
fragment TimesheetFields on Timesheet {
  weekStart
  weekEnd
  status
  days {
    date
    isWeeklyOff
    minutes
    timeOffMinutes
  }
  totals {
    expectedMinutes
    loggedMinutes
    billableMinutes
    nonBillableMinutes
    timeOffMinutes
  }
  rows {
    canReview
    task {
      ...TaskFields
    }
    entries {
      ...TimesheetEntryFields
    }
  }
}`) as unknown as TypedDocumentString<EmployeeTimesheetQuery, EmployeeTimesheetQueryVariables>;
export const TimesheetQueueDocument = new TypedDocumentString(`
    query TimesheetQueue($page: Int, $pageSize: Int) {
  timesheetQueue(page: $page, pageSize: $pageSize) {
    total
    page
    pageSize
    items {
      weekStart
      totalMinutes
      employee {
        id
        employeeCode
        firstName
        lastName
      }
      task {
        ...TaskFields
      }
      entries {
        ...TimesheetEntryFields
      }
    }
  }
}
    fragment TimesheetEntryFields on TimesheetEntry {
  id
  date
  minutes
  comment
  status
  reviewNote
  reviewedAt
  reviewedBy {
    id
    firstName
    lastName
  }
}
fragment TaskFields on TaskRef {
  id
  code
  name
  kind
  project {
    id
    code
    name
    clientName
  }
}`) as unknown as TypedDocumentString<TimesheetQueueQuery, TimesheetQueueQueryVariables>;
export const SaveTimesheetEntriesDocument = new TypedDocumentString(`
    mutation SaveTimesheetEntries($weekStart: String!, $entries: [TimesheetEntryInput!]!) {
  saveTimesheetEntries(weekStart: $weekStart, entries: $entries) {
    ...TimesheetFields
  }
}
    fragment TimesheetEntryFields on TimesheetEntry {
  id
  date
  minutes
  comment
  status
  reviewNote
  reviewedAt
  reviewedBy {
    id
    firstName
    lastName
  }
}
fragment TaskFields on TaskRef {
  id
  code
  name
  kind
  project {
    id
    code
    name
    clientName
  }
}
fragment TimesheetFields on Timesheet {
  weekStart
  weekEnd
  status
  days {
    date
    isWeeklyOff
    minutes
    timeOffMinutes
  }
  totals {
    expectedMinutes
    loggedMinutes
    billableMinutes
    nonBillableMinutes
    timeOffMinutes
  }
  rows {
    canReview
    task {
      ...TaskFields
    }
    entries {
      ...TimesheetEntryFields
    }
  }
}`) as unknown as TypedDocumentString<SaveTimesheetEntriesMutation, SaveTimesheetEntriesMutationVariables>;
export const SubmitTimesheetDocument = new TypedDocumentString(`
    mutation SubmitTimesheet($weekStart: String!, $dates: [String!]) {
  submitTimesheet(weekStart: $weekStart, dates: $dates) {
    ...TimesheetFields
  }
}
    fragment TimesheetEntryFields on TimesheetEntry {
  id
  date
  minutes
  comment
  status
  reviewNote
  reviewedAt
  reviewedBy {
    id
    firstName
    lastName
  }
}
fragment TaskFields on TaskRef {
  id
  code
  name
  kind
  project {
    id
    code
    name
    clientName
  }
}
fragment TimesheetFields on Timesheet {
  weekStart
  weekEnd
  status
  days {
    date
    isWeeklyOff
    minutes
    timeOffMinutes
  }
  totals {
    expectedMinutes
    loggedMinutes
    billableMinutes
    nonBillableMinutes
    timeOffMinutes
  }
  rows {
    canReview
    task {
      ...TaskFields
    }
    entries {
      ...TimesheetEntryFields
    }
  }
}`) as unknown as TypedDocumentString<SubmitTimesheetMutation, SubmitTimesheetMutationVariables>;
export const ReviewTimesheetDocument = new TypedDocumentString(`
    mutation ReviewTimesheet($employeeId: ID!, $weekStart: String!, $taskId: ID!, $approve: Boolean!, $note: String) {
  reviewTimesheet(
    employeeId: $employeeId
    weekStart: $weekStart
    taskId: $taskId
    approve: $approve
    note: $note
  )
}
    `) as unknown as TypedDocumentString<ReviewTimesheetMutation, ReviewTimesheetMutationVariables>;
export const MyTimesheetActivityDocument = new TypedDocumentString(`
    query MyTimesheetActivity($weekStart: String!) {
  myTimesheetActivity(weekStart: $weekStart) {
    action
    taskCount
    days
    note
    createdAt
    actor {
      id
      firstName
      lastName
    }
  }
}
    `) as unknown as TypedDocumentString<MyTimesheetActivityQuery, MyTimesheetActivityQueryVariables>;
export const MyRejectedDocument = new TypedDocumentString(`
    query MyRejected($page: Int, $pageSize: Int) {
  myRejectedTimesheets(page: $page, pageSize: $pageSize) {
    total
    page
    pageSize
    items {
      weekStart
      totalMinutes
      task {
        ...TaskFields
      }
      entries {
        ...TimesheetEntryFields
      }
    }
  }
}
    fragment TimesheetEntryFields on TimesheetEntry {
  id
  date
  minutes
  comment
  status
  reviewNote
  reviewedAt
  reviewedBy {
    id
    firstName
    lastName
  }
}
fragment TaskFields on TaskRef {
  id
  code
  name
  kind
  project {
    id
    code
    name
    clientName
  }
}`) as unknown as TypedDocumentString<MyRejectedQuery, MyRejectedQueryVariables>;
export const MyPastDueDocument = new TypedDocumentString(`
    query MyPastDue {
  myPastDueTimesheets {
    weekStart
    weekEnd
    reason
    loggedMinutes
    expectedMinutes
  }
}
    `) as unknown as TypedDocumentString<MyPastDueQuery, MyPastDueQueryVariables>;
export const MyProjectTimeDocument = new TypedDocumentString(`
    query MyProjectTime($from: String!, $to: String!) {
  myProjectTime(from: $from, to: $to) {
    totalMinutes
    approvedMinutes
    project {
      id
      code
      name
      clientName
    }
    tasks {
      minutes
      task {
        id
        code
        name
        kind
      }
    }
  }
}
    `) as unknown as TypedDocumentString<MyProjectTimeQuery, MyProjectTimeQueryVariables>;
export const MyProjectTimesheetsDocument = new TypedDocumentString(`
    query MyProjectTimesheets($projectId: ID!, $from: String!, $to: String!) {
  myProjectTimesheets(projectId: $projectId, from: $from, to: $to) {
    totalMinutes
    billableMinutes
    nonBillableMinutes
    weeks {
      weekStart
      weekEnd
      submittedAt
      billableMinutes
      nonBillableMinutes
      totalMinutes
      status
      tasks {
        minutes
        task {
          id
          code
          name
          kind
        }
      }
    }
  }
}
    `) as unknown as TypedDocumentString<MyProjectTimesheetsQuery, MyProjectTimesheetsQueryVariables>;
export const MyTimeSummaryDocument = new TypedDocumentString(`
    query MyTimeSummary($from: String!, $to: String!) {
  myTimeSummary(from: $from, to: $to) {
    weeks {
      weekStart
      expectedMinutes
      billableMinutes
      nonBillableMinutes
      timeOffMinutes
      loggedMinutes
    }
    totals {
      expectedMinutes
      loggedMinutes
      billableMinutes
      nonBillableMinutes
      timeOffMinutes
    }
  }
}
    `) as unknown as TypedDocumentString<MyTimeSummaryQuery, MyTimeSummaryQueryVariables>;