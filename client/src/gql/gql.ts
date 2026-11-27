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
    "\n  fragment DirectoryPersonFields on DirectoryPerson {\n    id\n    employeeCode\n    firstName\n    lastName\n    fullName\n    designation\n  }\n": typeof types.DirectoryPersonFieldsFragmentDoc,
    "\n  fragment DirectoryEmployeeFields on DirectoryEmployee {\n    id\n    employeeCode\n    firstName\n    lastName\n    fullName\n    workEmail\n    phone\n    designation\n    department\n    team\n    location\n    employmentType\n    status\n    joinedAt\n    reportsCount\n    manager { ...DirectoryPersonFields }\n  }\n": typeof types.DirectoryEmployeeFieldsFragmentDoc,
    "\n  query DirectoryList(\n    $page: Int\n    $pageSize: Int\n    $search: String\n    $departmentId: ID\n    $designationId: ID\n    $locationId: ID\n    $teamId: ID\n    $managerId: ID\n    $status: EmploymentStatus\n    $employmentType: EmploymentType\n    $sortBy: DirectorySortField\n    $sortDir: DirectorySortDirection\n  ) {\n    employeeDirectory(\n      page: $page\n      pageSize: $pageSize\n      search: $search\n      departmentId: $departmentId\n      designationId: $designationId\n      locationId: $locationId\n      teamId: $teamId\n      managerId: $managerId\n      status: $status\n      employmentType: $employmentType\n      sortBy: $sortBy\n      sortDir: $sortDir\n    ) {\n      total\n      page\n      pageSize\n      items { ...DirectoryEmployeeFields }\n    }\n  }\n": typeof types.DirectoryListDocument,
    "\n  query DirectoryCard($employeeId: ID!) {\n    employeeCard(employeeId: $employeeId) { ...DirectoryEmployeeFields }\n  }\n": typeof types.DirectoryCardDocument,
    "\n  query DirectoryMyManager {\n    myManager { ...DirectoryEmployeeFields }\n  }\n": typeof types.DirectoryMyManagerDocument,
    "\n  query DirectoryReportingChain($employeeId: ID) {\n    reportingChain(employeeId: $employeeId) { ...DirectoryEmployeeFields }\n  }\n": typeof types.DirectoryReportingChainDocument,
    "\n  query DirectoryDirectReports($employeeId: ID, $page: Int, $pageSize: Int, $search: String) {\n    directReports(employeeId: $employeeId, page: $page, pageSize: $pageSize, search: $search) {\n      total\n      page\n      pageSize\n      items { ...DirectoryEmployeeFields }\n    }\n  }\n": typeof types.DirectoryDirectReportsDocument,
    "\n  query DirectoryOrgRoots {\n    orgTree(depth: 1) {\n      reportsCount\n      employee { ...DirectoryEmployeeFields }\n      children {\n        reportsCount\n        employee { ...DirectoryEmployeeFields }\n      }\n    }\n  }\n": typeof types.DirectoryOrgRootsDocument,
    "\n  query DirectoryOrgChildren($rootId: ID) {\n    orgTree(rootId: $rootId, depth: 1) {\n      children {\n        reportsCount\n        employee { ...DirectoryEmployeeFields }\n      }\n    }\n  }\n": typeof types.DirectoryOrgChildrenDocument,
    "\n  query MyPerformanceGoals {\n    myGoals {\n      id\n      title\n      description\n      target\n      priority\n      startsAt\n      dueAt\n      status\n      progress\n      approvalStatus\n      changeRequestPending\n      deletionRequested\n      scope\n      employee { id employeeCode firstName lastName }\n      successMetric { progressType startValue endValue direction metricName autoUpdate dataSource }\n      keyResults {\n        id name position completed\n        details {\n          progress deletionRequested description scope priority startsAt dueAt\n          successMetric { progressType startValue endValue direction metricName autoUpdate dataSource }\n          employee { id employeeCode firstName lastName }\n        }\n      }\n      history { id progress status comment createdAt actor { id firstName lastName } }\n    }\n  }\n": typeof types.MyPerformanceGoalsDocument,
    "\n  query PerformanceGoals($employeeId: ID) {\n    goals(employeeId: $employeeId) {\n      id\n      title\n      description\n      target\n      priority\n      startsAt\n      dueAt\n      status\n      progress\n      approvalStatus\n      changeRequestPending\n      deletionRequested\n      scope\n      employee { id employeeCode firstName lastName }\n      successMetric { progressType startValue endValue direction metricName autoUpdate dataSource }\n      keyResults {\n        id name position completed\n        details {\n          progress deletionRequested description scope priority startsAt dueAt\n          successMetric { progressType startValue endValue direction metricName autoUpdate dataSource }\n          employee { id employeeCode firstName lastName }\n        }\n      }\n      history { id progress status comment createdAt actor { id firstName lastName } }\n    }\n  }\n": typeof types.PerformanceGoalsDocument,
    "\n  query PerformanceGoal($id: ID!) {\n    goal(id: $id) {\n      id\n      title\n      description\n      target\n      priority\n      startsAt\n      dueAt\n      status\n      progress\n      approvalStatus\n      changeRequestPending\n      deletionRequested\n      scope\n      employee { id employeeCode firstName lastName }\n      successMetric { progressType startValue endValue direction metricName autoUpdate dataSource }\n      keyResults {\n        id name position completed\n        details {\n          progress deletionRequested description scope priority startsAt dueAt\n          successMetric { progressType startValue endValue direction metricName autoUpdate dataSource }\n          employee { id employeeCode firstName lastName }\n        }\n      }\n      history { id progress status comment createdAt actor { id firstName lastName } }\n    }\n  }\n": typeof types.PerformanceGoalDocument,
    "\n  query PendingPerformanceGoalApprovals {\n    pendingGoalApprovals {\n      id\n      title\n      description\n      target\n      priority\n      startsAt\n      dueAt\n      status\n      progress\n      approvalStatus\n      changeRequestPending\n      deletionRequested\n      scope\n      employee { id employeeCode firstName lastName }\n      successMetric { progressType startValue endValue direction metricName autoUpdate dataSource }\n      keyResults {\n        id name position completed\n        details {\n          progress deletionRequested description scope priority startsAt dueAt\n          successMetric { progressType startValue endValue direction metricName autoUpdate dataSource }\n          employee { id employeeCode firstName lastName }\n        }\n      }\n      history { id progress status comment createdAt actor { id firstName lastName } }\n    }\n  }\n": typeof types.PendingPerformanceGoalApprovalsDocument,
    "\n  query PendingGoalChangeRequests {\n    pendingGoalChangeRequests {\n      id\n      type\n      keyResultId\n      keyResultName\n      requester { id employeeCode firstName lastName }\n      createdAt\n      requestedChanges\n      goal {\n        id title description target priority startsAt dueAt status progress approvalStatus changeRequestPending deletionRequested scope\n        employee { id employeeCode firstName lastName }\n        successMetric { progressType startValue endValue direction metricName autoUpdate dataSource }\n        keyResults {\n          id name position completed\n          details {\n            progress deletionRequested description scope priority startsAt dueAt\n            successMetric { progressType startValue endValue direction metricName autoUpdate dataSource }\n            employee { id employeeCode firstName lastName }\n          }\n        }\n        history { id progress status comment createdAt actor { id firstName lastName } }\n      }\n    }\n  }\n": typeof types.PendingGoalChangeRequestsDocument,
    "\n  query PerformanceFeedback($id: ID!) {\n    feedback(id: $id) {\n      id\n      category\n      visibility\n      message\n      createdAt\n      sender { id firstName lastName }\n      recipient { id firstName lastName }\n    }\n  }\n": typeof types.PerformanceFeedbackDocument,
    "\n  query PerformanceFeedbackHistory($employeeId: ID) {\n    feedbackHistory(employeeId: $employeeId) {\n      id\n      category\n      visibility\n      message\n      createdAt\n      sender { id firstName lastName }\n      recipient { id firstName lastName }\n    }\n  }\n": typeof types.PerformanceFeedbackHistoryDocument,
    "\n  mutation CreatePerformanceGoal($input: PerformanceGoalInput!) {\n    createGoal(input: $input) {\n      id\n      title\n      description\n      target\n      priority\n      startsAt\n      dueAt\n      status\n      progress\n      approvalStatus\n      changeRequestPending\n      deletionRequested\n      scope\n      employee { id employeeCode firstName lastName }\n      successMetric { progressType startValue endValue direction metricName autoUpdate dataSource }\n      keyResults {\n        id name position completed\n        details {\n          progress deletionRequested description scope priority startsAt dueAt\n          successMetric { progressType startValue endValue direction metricName autoUpdate dataSource }\n          employee { id employeeCode firstName lastName }\n        }\n      }\n      history { id progress status comment createdAt actor { id firstName lastName } }\n    }\n  }\n": typeof types.CreatePerformanceGoalDocument,
    "\n  mutation UpdatePerformanceGoalKeyResult($goalId: ID!, $keyResultId: ID!, $input: GoalKeyResultUpdateInput!) {\n    updateGoalKeyResult(goalId: $goalId, keyResultId: $keyResultId, input: $input) {\n      id\n      name\n      position\n      completed\n      details {\n        progress deletionRequested description scope priority startsAt dueAt\n        successMetric { progressType startValue endValue direction metricName autoUpdate dataSource }\n        employee { id employeeCode firstName lastName }\n      }\n    }\n  }\n": typeof types.UpdatePerformanceGoalKeyResultDocument,
    "\n  mutation AddPerformanceGoalKeyResult($goalId: ID!, $input: GoalKeyResultCreateInput!) {\n    addGoalKeyResult(goalId: $goalId, input: $input)\n  }\n": typeof types.AddPerformanceGoalKeyResultDocument,
    "\n  mutation DeletePerformanceGoalKeyResult($goalId: ID!, $keyResultId: ID!) {\n    deleteGoalKeyResult(goalId: $goalId, keyResultId: $keyResultId)\n  }\n": typeof types.DeletePerformanceGoalKeyResultDocument,
    "\n  mutation UpdatePerformanceGoal($id: ID!, $input: PerformanceGoalUpdateInput!) {\n    updateGoal(id: $id, input: $input) { id }\n  }\n": typeof types.UpdatePerformanceGoalDocument,
    "\n  mutation DeletePerformanceGoal($id: ID!) {\n    deleteGoal(id: $id)\n  }\n": typeof types.DeletePerformanceGoalDocument,
    "\n  mutation UpdatePerformanceGoalProgress($id: ID!, $progress: Int!, $comment: String) {\n    updateGoalProgress(id: $id, progress: $progress, comment: $comment) { id progress }\n  }\n": typeof types.UpdatePerformanceGoalProgressDocument,
    "\n  mutation ReviewPerformanceGoal($id: ID!, $decision: GoalApprovalDecision!, $note: String) {\n    reviewGoal(id: $id, decision: $decision, note: $note) { id progress status approvalStatus }\n  }\n": typeof types.ReviewPerformanceGoalDocument,
    "\n  mutation ReviewGoalChangeRequest($id: ID!, $decision: GoalChangeDecision!, $note: String) {\n    reviewGoalChangeRequest(id: $id, decision: $decision, note: $note)\n  }\n": typeof types.ReviewGoalChangeRequestDocument,
    "\n  mutation CreatePerformanceFeedback($input: PerformanceFeedbackInput!) {\n    createFeedback(input: $input) { id }\n  }\n": typeof types.CreatePerformanceFeedbackDocument,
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
    "\n  fragment DirectoryPersonFields on DirectoryPerson {\n    id\n    employeeCode\n    firstName\n    lastName\n    fullName\n    designation\n  }\n": types.DirectoryPersonFieldsFragmentDoc,
    "\n  fragment DirectoryEmployeeFields on DirectoryEmployee {\n    id\n    employeeCode\n    firstName\n    lastName\n    fullName\n    workEmail\n    phone\n    designation\n    department\n    team\n    location\n    employmentType\n    status\n    joinedAt\n    reportsCount\n    manager { ...DirectoryPersonFields }\n  }\n": types.DirectoryEmployeeFieldsFragmentDoc,
    "\n  query DirectoryList(\n    $page: Int\n    $pageSize: Int\n    $search: String\n    $departmentId: ID\n    $designationId: ID\n    $locationId: ID\n    $teamId: ID\n    $managerId: ID\n    $status: EmploymentStatus\n    $employmentType: EmploymentType\n    $sortBy: DirectorySortField\n    $sortDir: DirectorySortDirection\n  ) {\n    employeeDirectory(\n      page: $page\n      pageSize: $pageSize\n      search: $search\n      departmentId: $departmentId\n      designationId: $designationId\n      locationId: $locationId\n      teamId: $teamId\n      managerId: $managerId\n      status: $status\n      employmentType: $employmentType\n      sortBy: $sortBy\n      sortDir: $sortDir\n    ) {\n      total\n      page\n      pageSize\n      items { ...DirectoryEmployeeFields }\n    }\n  }\n": types.DirectoryListDocument,
    "\n  query DirectoryCard($employeeId: ID!) {\n    employeeCard(employeeId: $employeeId) { ...DirectoryEmployeeFields }\n  }\n": types.DirectoryCardDocument,
    "\n  query DirectoryMyManager {\n    myManager { ...DirectoryEmployeeFields }\n  }\n": types.DirectoryMyManagerDocument,
    "\n  query DirectoryReportingChain($employeeId: ID) {\n    reportingChain(employeeId: $employeeId) { ...DirectoryEmployeeFields }\n  }\n": types.DirectoryReportingChainDocument,
    "\n  query DirectoryDirectReports($employeeId: ID, $page: Int, $pageSize: Int, $search: String) {\n    directReports(employeeId: $employeeId, page: $page, pageSize: $pageSize, search: $search) {\n      total\n      page\n      pageSize\n      items { ...DirectoryEmployeeFields }\n    }\n  }\n": types.DirectoryDirectReportsDocument,
    "\n  query DirectoryOrgRoots {\n    orgTree(depth: 1) {\n      reportsCount\n      employee { ...DirectoryEmployeeFields }\n      children {\n        reportsCount\n        employee { ...DirectoryEmployeeFields }\n      }\n    }\n  }\n": types.DirectoryOrgRootsDocument,
    "\n  query DirectoryOrgChildren($rootId: ID) {\n    orgTree(rootId: $rootId, depth: 1) {\n      children {\n        reportsCount\n        employee { ...DirectoryEmployeeFields }\n      }\n    }\n  }\n": types.DirectoryOrgChildrenDocument,
    "\n  query MyPerformanceGoals {\n    myGoals {\n      id\n      title\n      description\n      target\n      priority\n      startsAt\n      dueAt\n      status\n      progress\n      approvalStatus\n      changeRequestPending\n      deletionRequested\n      scope\n      employee { id employeeCode firstName lastName }\n      successMetric { progressType startValue endValue direction metricName autoUpdate dataSource }\n      keyResults {\n        id name position completed\n        details {\n          progress deletionRequested description scope priority startsAt dueAt\n          successMetric { progressType startValue endValue direction metricName autoUpdate dataSource }\n          employee { id employeeCode firstName lastName }\n        }\n      }\n      history { id progress status comment createdAt actor { id firstName lastName } }\n    }\n  }\n": types.MyPerformanceGoalsDocument,
    "\n  query PerformanceGoals($employeeId: ID) {\n    goals(employeeId: $employeeId) {\n      id\n      title\n      description\n      target\n      priority\n      startsAt\n      dueAt\n      status\n      progress\n      approvalStatus\n      changeRequestPending\n      deletionRequested\n      scope\n      employee { id employeeCode firstName lastName }\n      successMetric { progressType startValue endValue direction metricName autoUpdate dataSource }\n      keyResults {\n        id name position completed\n        details {\n          progress deletionRequested description scope priority startsAt dueAt\n          successMetric { progressType startValue endValue direction metricName autoUpdate dataSource }\n          employee { id employeeCode firstName lastName }\n        }\n      }\n      history { id progress status comment createdAt actor { id firstName lastName } }\n    }\n  }\n": types.PerformanceGoalsDocument,
    "\n  query PerformanceGoal($id: ID!) {\n    goal(id: $id) {\n      id\n      title\n      description\n      target\n      priority\n      startsAt\n      dueAt\n      status\n      progress\n      approvalStatus\n      changeRequestPending\n      deletionRequested\n      scope\n      employee { id employeeCode firstName lastName }\n      successMetric { progressType startValue endValue direction metricName autoUpdate dataSource }\n      keyResults {\n        id name position completed\n        details {\n          progress deletionRequested description scope priority startsAt dueAt\n          successMetric { progressType startValue endValue direction metricName autoUpdate dataSource }\n          employee { id employeeCode firstName lastName }\n        }\n      }\n      history { id progress status comment createdAt actor { id firstName lastName } }\n    }\n  }\n": types.PerformanceGoalDocument,
    "\n  query PendingPerformanceGoalApprovals {\n    pendingGoalApprovals {\n      id\n      title\n      description\n      target\n      priority\n      startsAt\n      dueAt\n      status\n      progress\n      approvalStatus\n      changeRequestPending\n      deletionRequested\n      scope\n      employee { id employeeCode firstName lastName }\n      successMetric { progressType startValue endValue direction metricName autoUpdate dataSource }\n      keyResults {\n        id name position completed\n        details {\n          progress deletionRequested description scope priority startsAt dueAt\n          successMetric { progressType startValue endValue direction metricName autoUpdate dataSource }\n          employee { id employeeCode firstName lastName }\n        }\n      }\n      history { id progress status comment createdAt actor { id firstName lastName } }\n    }\n  }\n": types.PendingPerformanceGoalApprovalsDocument,
    "\n  query PendingGoalChangeRequests {\n    pendingGoalChangeRequests {\n      id\n      type\n      keyResultId\n      keyResultName\n      requester { id employeeCode firstName lastName }\n      createdAt\n      requestedChanges\n      goal {\n        id title description target priority startsAt dueAt status progress approvalStatus changeRequestPending deletionRequested scope\n        employee { id employeeCode firstName lastName }\n        successMetric { progressType startValue endValue direction metricName autoUpdate dataSource }\n        keyResults {\n          id name position completed\n          details {\n            progress deletionRequested description scope priority startsAt dueAt\n            successMetric { progressType startValue endValue direction metricName autoUpdate dataSource }\n            employee { id employeeCode firstName lastName }\n          }\n        }\n        history { id progress status comment createdAt actor { id firstName lastName } }\n      }\n    }\n  }\n": types.PendingGoalChangeRequestsDocument,
    "\n  query PerformanceFeedback($id: ID!) {\n    feedback(id: $id) {\n      id\n      category\n      visibility\n      message\n      createdAt\n      sender { id firstName lastName }\n      recipient { id firstName lastName }\n    }\n  }\n": types.PerformanceFeedbackDocument,
    "\n  query PerformanceFeedbackHistory($employeeId: ID) {\n    feedbackHistory(employeeId: $employeeId) {\n      id\n      category\n      visibility\n      message\n      createdAt\n      sender { id firstName lastName }\n      recipient { id firstName lastName }\n    }\n  }\n": types.PerformanceFeedbackHistoryDocument,
    "\n  mutation CreatePerformanceGoal($input: PerformanceGoalInput!) {\n    createGoal(input: $input) {\n      id\n      title\n      description\n      target\n      priority\n      startsAt\n      dueAt\n      status\n      progress\n      approvalStatus\n      changeRequestPending\n      deletionRequested\n      scope\n      employee { id employeeCode firstName lastName }\n      successMetric { progressType startValue endValue direction metricName autoUpdate dataSource }\n      keyResults {\n        id name position completed\n        details {\n          progress deletionRequested description scope priority startsAt dueAt\n          successMetric { progressType startValue endValue direction metricName autoUpdate dataSource }\n          employee { id employeeCode firstName lastName }\n        }\n      }\n      history { id progress status comment createdAt actor { id firstName lastName } }\n    }\n  }\n": types.CreatePerformanceGoalDocument,
    "\n  mutation UpdatePerformanceGoalKeyResult($goalId: ID!, $keyResultId: ID!, $input: GoalKeyResultUpdateInput!) {\n    updateGoalKeyResult(goalId: $goalId, keyResultId: $keyResultId, input: $input) {\n      id\n      name\n      position\n      completed\n      details {\n        progress deletionRequested description scope priority startsAt dueAt\n        successMetric { progressType startValue endValue direction metricName autoUpdate dataSource }\n        employee { id employeeCode firstName lastName }\n      }\n    }\n  }\n": types.UpdatePerformanceGoalKeyResultDocument,
    "\n  mutation AddPerformanceGoalKeyResult($goalId: ID!, $input: GoalKeyResultCreateInput!) {\n    addGoalKeyResult(goalId: $goalId, input: $input)\n  }\n": types.AddPerformanceGoalKeyResultDocument,
    "\n  mutation DeletePerformanceGoalKeyResult($goalId: ID!, $keyResultId: ID!) {\n    deleteGoalKeyResult(goalId: $goalId, keyResultId: $keyResultId)\n  }\n": types.DeletePerformanceGoalKeyResultDocument,
    "\n  mutation UpdatePerformanceGoal($id: ID!, $input: PerformanceGoalUpdateInput!) {\n    updateGoal(id: $id, input: $input) { id }\n  }\n": types.UpdatePerformanceGoalDocument,
    "\n  mutation DeletePerformanceGoal($id: ID!) {\n    deleteGoal(id: $id)\n  }\n": types.DeletePerformanceGoalDocument,
    "\n  mutation UpdatePerformanceGoalProgress($id: ID!, $progress: Int!, $comment: String) {\n    updateGoalProgress(id: $id, progress: $progress, comment: $comment) { id progress }\n  }\n": types.UpdatePerformanceGoalProgressDocument,
    "\n  mutation ReviewPerformanceGoal($id: ID!, $decision: GoalApprovalDecision!, $note: String) {\n    reviewGoal(id: $id, decision: $decision, note: $note) { id progress status approvalStatus }\n  }\n": types.ReviewPerformanceGoalDocument,
    "\n  mutation ReviewGoalChangeRequest($id: ID!, $decision: GoalChangeDecision!, $note: String) {\n    reviewGoalChangeRequest(id: $id, decision: $decision, note: $note)\n  }\n": types.ReviewGoalChangeRequestDocument,
    "\n  mutation CreatePerformanceFeedback($input: PerformanceFeedbackInput!) {\n    createFeedback(input: $input) { id }\n  }\n": types.CreatePerformanceFeedbackDocument,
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
export function graphql(source: "\n  fragment DirectoryPersonFields on DirectoryPerson {\n    id\n    employeeCode\n    firstName\n    lastName\n    fullName\n    designation\n  }\n"): typeof import('./graphql').DirectoryPersonFieldsFragmentDoc;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  fragment DirectoryEmployeeFields on DirectoryEmployee {\n    id\n    employeeCode\n    firstName\n    lastName\n    fullName\n    workEmail\n    phone\n    designation\n    department\n    team\n    location\n    employmentType\n    status\n    joinedAt\n    reportsCount\n    manager { ...DirectoryPersonFields }\n  }\n"): typeof import('./graphql').DirectoryEmployeeFieldsFragmentDoc;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query DirectoryList(\n    $page: Int\n    $pageSize: Int\n    $search: String\n    $departmentId: ID\n    $designationId: ID\n    $locationId: ID\n    $teamId: ID\n    $managerId: ID\n    $status: EmploymentStatus\n    $employmentType: EmploymentType\n    $sortBy: DirectorySortField\n    $sortDir: DirectorySortDirection\n  ) {\n    employeeDirectory(\n      page: $page\n      pageSize: $pageSize\n      search: $search\n      departmentId: $departmentId\n      designationId: $designationId\n      locationId: $locationId\n      teamId: $teamId\n      managerId: $managerId\n      status: $status\n      employmentType: $employmentType\n      sortBy: $sortBy\n      sortDir: $sortDir\n    ) {\n      total\n      page\n      pageSize\n      items { ...DirectoryEmployeeFields }\n    }\n  }\n"): typeof import('./graphql').DirectoryListDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query DirectoryCard($employeeId: ID!) {\n    employeeCard(employeeId: $employeeId) { ...DirectoryEmployeeFields }\n  }\n"): typeof import('./graphql').DirectoryCardDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query DirectoryMyManager {\n    myManager { ...DirectoryEmployeeFields }\n  }\n"): typeof import('./graphql').DirectoryMyManagerDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query DirectoryReportingChain($employeeId: ID) {\n    reportingChain(employeeId: $employeeId) { ...DirectoryEmployeeFields }\n  }\n"): typeof import('./graphql').DirectoryReportingChainDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query DirectoryDirectReports($employeeId: ID, $page: Int, $pageSize: Int, $search: String) {\n    directReports(employeeId: $employeeId, page: $page, pageSize: $pageSize, search: $search) {\n      total\n      page\n      pageSize\n      items { ...DirectoryEmployeeFields }\n    }\n  }\n"): typeof import('./graphql').DirectoryDirectReportsDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query DirectoryOrgRoots {\n    orgTree(depth: 1) {\n      reportsCount\n      employee { ...DirectoryEmployeeFields }\n      children {\n        reportsCount\n        employee { ...DirectoryEmployeeFields }\n      }\n    }\n  }\n"): typeof import('./graphql').DirectoryOrgRootsDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query DirectoryOrgChildren($rootId: ID) {\n    orgTree(rootId: $rootId, depth: 1) {\n      children {\n        reportsCount\n        employee { ...DirectoryEmployeeFields }\n      }\n    }\n  }\n"): typeof import('./graphql').DirectoryOrgChildrenDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query MyPerformanceGoals {\n    myGoals {\n      id\n      title\n      description\n      target\n      priority\n      startsAt\n      dueAt\n      status\n      progress\n      approvalStatus\n      changeRequestPending\n      deletionRequested\n      scope\n      employee { id employeeCode firstName lastName }\n      successMetric { progressType startValue endValue direction metricName autoUpdate dataSource }\n      keyResults {\n        id name position completed\n        details {\n          progress deletionRequested description scope priority startsAt dueAt\n          successMetric { progressType startValue endValue direction metricName autoUpdate dataSource }\n          employee { id employeeCode firstName lastName }\n        }\n      }\n      history { id progress status comment createdAt actor { id firstName lastName } }\n    }\n  }\n"): typeof import('./graphql').MyPerformanceGoalsDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query PerformanceGoals($employeeId: ID) {\n    goals(employeeId: $employeeId) {\n      id\n      title\n      description\n      target\n      priority\n      startsAt\n      dueAt\n      status\n      progress\n      approvalStatus\n      changeRequestPending\n      deletionRequested\n      scope\n      employee { id employeeCode firstName lastName }\n      successMetric { progressType startValue endValue direction metricName autoUpdate dataSource }\n      keyResults {\n        id name position completed\n        details {\n          progress deletionRequested description scope priority startsAt dueAt\n          successMetric { progressType startValue endValue direction metricName autoUpdate dataSource }\n          employee { id employeeCode firstName lastName }\n        }\n      }\n      history { id progress status comment createdAt actor { id firstName lastName } }\n    }\n  }\n"): typeof import('./graphql').PerformanceGoalsDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query PerformanceGoal($id: ID!) {\n    goal(id: $id) {\n      id\n      title\n      description\n      target\n      priority\n      startsAt\n      dueAt\n      status\n      progress\n      approvalStatus\n      changeRequestPending\n      deletionRequested\n      scope\n      employee { id employeeCode firstName lastName }\n      successMetric { progressType startValue endValue direction metricName autoUpdate dataSource }\n      keyResults {\n        id name position completed\n        details {\n          progress deletionRequested description scope priority startsAt dueAt\n          successMetric { progressType startValue endValue direction metricName autoUpdate dataSource }\n          employee { id employeeCode firstName lastName }\n        }\n      }\n      history { id progress status comment createdAt actor { id firstName lastName } }\n    }\n  }\n"): typeof import('./graphql').PerformanceGoalDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query PendingPerformanceGoalApprovals {\n    pendingGoalApprovals {\n      id\n      title\n      description\n      target\n      priority\n      startsAt\n      dueAt\n      status\n      progress\n      approvalStatus\n      changeRequestPending\n      deletionRequested\n      scope\n      employee { id employeeCode firstName lastName }\n      successMetric { progressType startValue endValue direction metricName autoUpdate dataSource }\n      keyResults {\n        id name position completed\n        details {\n          progress deletionRequested description scope priority startsAt dueAt\n          successMetric { progressType startValue endValue direction metricName autoUpdate dataSource }\n          employee { id employeeCode firstName lastName }\n        }\n      }\n      history { id progress status comment createdAt actor { id firstName lastName } }\n    }\n  }\n"): typeof import('./graphql').PendingPerformanceGoalApprovalsDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query PendingGoalChangeRequests {\n    pendingGoalChangeRequests {\n      id\n      type\n      keyResultId\n      keyResultName\n      requester { id employeeCode firstName lastName }\n      createdAt\n      requestedChanges\n      goal {\n        id title description target priority startsAt dueAt status progress approvalStatus changeRequestPending deletionRequested scope\n        employee { id employeeCode firstName lastName }\n        successMetric { progressType startValue endValue direction metricName autoUpdate dataSource }\n        keyResults {\n          id name position completed\n          details {\n            progress deletionRequested description scope priority startsAt dueAt\n            successMetric { progressType startValue endValue direction metricName autoUpdate dataSource }\n            employee { id employeeCode firstName lastName }\n          }\n        }\n        history { id progress status comment createdAt actor { id firstName lastName } }\n      }\n    }\n  }\n"): typeof import('./graphql').PendingGoalChangeRequestsDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query PerformanceFeedback($id: ID!) {\n    feedback(id: $id) {\n      id\n      category\n      visibility\n      message\n      createdAt\n      sender { id firstName lastName }\n      recipient { id firstName lastName }\n    }\n  }\n"): typeof import('./graphql').PerformanceFeedbackDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  query PerformanceFeedbackHistory($employeeId: ID) {\n    feedbackHistory(employeeId: $employeeId) {\n      id\n      category\n      visibility\n      message\n      createdAt\n      sender { id firstName lastName }\n      recipient { id firstName lastName }\n    }\n  }\n"): typeof import('./graphql').PerformanceFeedbackHistoryDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation CreatePerformanceGoal($input: PerformanceGoalInput!) {\n    createGoal(input: $input) {\n      id\n      title\n      description\n      target\n      priority\n      startsAt\n      dueAt\n      status\n      progress\n      approvalStatus\n      changeRequestPending\n      deletionRequested\n      scope\n      employee { id employeeCode firstName lastName }\n      successMetric { progressType startValue endValue direction metricName autoUpdate dataSource }\n      keyResults {\n        id name position completed\n        details {\n          progress deletionRequested description scope priority startsAt dueAt\n          successMetric { progressType startValue endValue direction metricName autoUpdate dataSource }\n          employee { id employeeCode firstName lastName }\n        }\n      }\n      history { id progress status comment createdAt actor { id firstName lastName } }\n    }\n  }\n"): typeof import('./graphql').CreatePerformanceGoalDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation UpdatePerformanceGoalKeyResult($goalId: ID!, $keyResultId: ID!, $input: GoalKeyResultUpdateInput!) {\n    updateGoalKeyResult(goalId: $goalId, keyResultId: $keyResultId, input: $input) {\n      id\n      name\n      position\n      completed\n      details {\n        progress deletionRequested description scope priority startsAt dueAt\n        successMetric { progressType startValue endValue direction metricName autoUpdate dataSource }\n        employee { id employeeCode firstName lastName }\n      }\n    }\n  }\n"): typeof import('./graphql').UpdatePerformanceGoalKeyResultDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation AddPerformanceGoalKeyResult($goalId: ID!, $input: GoalKeyResultCreateInput!) {\n    addGoalKeyResult(goalId: $goalId, input: $input)\n  }\n"): typeof import('./graphql').AddPerformanceGoalKeyResultDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation DeletePerformanceGoalKeyResult($goalId: ID!, $keyResultId: ID!) {\n    deleteGoalKeyResult(goalId: $goalId, keyResultId: $keyResultId)\n  }\n"): typeof import('./graphql').DeletePerformanceGoalKeyResultDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation UpdatePerformanceGoal($id: ID!, $input: PerformanceGoalUpdateInput!) {\n    updateGoal(id: $id, input: $input) { id }\n  }\n"): typeof import('./graphql').UpdatePerformanceGoalDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation DeletePerformanceGoal($id: ID!) {\n    deleteGoal(id: $id)\n  }\n"): typeof import('./graphql').DeletePerformanceGoalDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation UpdatePerformanceGoalProgress($id: ID!, $progress: Int!, $comment: String) {\n    updateGoalProgress(id: $id, progress: $progress, comment: $comment) { id progress }\n  }\n"): typeof import('./graphql').UpdatePerformanceGoalProgressDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation ReviewPerformanceGoal($id: ID!, $decision: GoalApprovalDecision!, $note: String) {\n    reviewGoal(id: $id, decision: $decision, note: $note) { id progress status approvalStatus }\n  }\n"): typeof import('./graphql').ReviewPerformanceGoalDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation ReviewGoalChangeRequest($id: ID!, $decision: GoalChangeDecision!, $note: String) {\n    reviewGoalChangeRequest(id: $id, decision: $decision, note: $note)\n  }\n"): typeof import('./graphql').ReviewGoalChangeRequestDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "\n  mutation CreatePerformanceFeedback($input: PerformanceFeedbackInput!) {\n    createFeedback(input: $input) { id }\n  }\n"): typeof import('./graphql').CreatePerformanceFeedbackDocument;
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
