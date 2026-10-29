export const timesheetTypeDefs = `#graphql
  enum EntryStatus { DRAFT SUBMITTED APPROVED REJECTED }
  enum TimesheetStatus { EMPTY DRAFT SUBMITTED PARTIALLY_APPROVED APPROVED REJECTED }

  type ProjectRef { id: ID!, code: String!, name: String!, clientName: String }
  type TaskRef { id: ID!, code: String!, name: String!, kind: TaskKind!, project: ProjectRef! }

  type TimesheetEntry {
    id: ID!
    date: String!
    minutes: Int!
    comment: String
    status: EntryStatus!
    reviewNote: String
    reviewedAt: String
    reviewedBy: EmployeeRef
  }

  type TimesheetRow { task: TaskRef!, entries: [TimesheetEntry!]!, canReview: Boolean! }
  type TimesheetDay { date: String!, isWeeklyOff: Boolean!, minutes: Int!, timeOffMinutes: Int! }
  type TimesheetTotals {
    expectedMinutes: Int!
    loggedMinutes: Int!
    billableMinutes: Int!
    nonBillableMinutes: Int!
    timeOffMinutes: Int!
  }

  type Timesheet {
    weekStart: String!
    weekEnd: String!
    status: TimesheetStatus!
    days: [TimesheetDay!]!
    rows: [TimesheetRow!]!
    totals: TimesheetTotals!
  }

  type TeamTimesheetRow {
    employee: EmployeeRef!
    status: TimesheetStatus!
    loggedMinutes: Int!
    expectedMinutes: Int!
    pendingCount: Int!
  }
  type TeamTimesheetPage { items: [TeamTimesheetRow!]!, total: Int!, page: Int!, pageSize: Int! }

  # one item per employee + week + task, which is what a reviewer approves
  type TimesheetApproval {
    employee: EmployeeRef!
    weekStart: String!
    task: TaskRef!
    entries: [TimesheetEntry!]!
    totalMinutes: Int!
  }
  type TimesheetApprovalPage { items: [TimesheetApproval!]!, total: Int!, page: Int!, pageSize: Int! }

  enum TimesheetAction { SUBMITTED APPROVED REJECTED }
  enum PastDueReason { MISSING UNSUBMITTED }

  type TimesheetActivityItem {
    action: TimesheetAction!
    actor: EmployeeRef!
    taskCount: Int!
    days: Int!
    note: String
    createdAt: String!
  }

  type RejectedTimesheet { weekStart: String!, task: TaskRef!, entries: [TimesheetEntry!]!, totalMinutes: Int! }
  type RejectedTimesheetPage { items: [RejectedTimesheet!]!, total: Int!, page: Int!, pageSize: Int! }

  type PastDueWeek {
    weekStart: String!
    weekEnd: String!
    reason: PastDueReason!
    loggedMinutes: Int!
    expectedMinutes: Int!
  }

  type TaskTime { task: TaskRef!, minutes: Int! }
  type ProjectTime { project: ProjectRef!, totalMinutes: Int!, approvedMinutes: Int!, tasks: [TaskTime!]! }

  type ProjectTimesheetWeek {
    weekStart: String!
    weekEnd: String!
    submittedAt: String
    billableMinutes: Int!
    nonBillableMinutes: Int!
    totalMinutes: Int!
    status: TimesheetStatus!
    tasks: [TaskTime!]!
  }
  type ProjectTimesheets {
    totalMinutes: Int!
    billableMinutes: Int!
    nonBillableMinutes: Int!
    weeks: [ProjectTimesheetWeek!]!
  }

  type TimeSummaryWeek {
    weekStart: String!
    expectedMinutes: Int!
    billableMinutes: Int!
    nonBillableMinutes: Int!
    timeOffMinutes: Int!
    loggedMinutes: Int!
  }
  type TimeSummary { weeks: [TimeSummaryWeek!]!, totals: TimesheetTotals! }

  input TimesheetEntryInput {
    taskId: ID!
    date: String!       # YYYY-MM-DD
    minutes: Int!       # 0 clears the cell
    comment: String
  }

  extend type Query {
    myTimesheet(weekStart: String!): Timesheet!             # weekStart must be a Monday
    teamTimesheets(weekStart: String!, page: Int, pageSize: Int, search: String): TeamTimesheetPage!
    employeeTimesheet(employeeId: ID!, weekStart: String!): Timesheet!
    timesheetQueue(page: Int, pageSize: Int): TimesheetApprovalPage!
    myTimesheetActivity(weekStart: String!): [TimesheetActivityItem!]!
    myRejectedTimesheets(page: Int, pageSize: Int): RejectedTimesheetPage!
    myPastDueTimesheets: [PastDueWeek!]!
    myProjectTime(from: String!, to: String!): [ProjectTime!]!
    myProjectTimesheets(projectId: ID!, from: String!, to: String!): ProjectTimesheets!
    myTimeSummary(from: String!, to: String!): TimeSummary!
  }

  extend type Mutation {
    saveTimesheetEntries(weekStart: String!, entries: [TimesheetEntryInput!]!): Timesheet!
    submitTimesheet(weekStart: String!, dates: [String!]): Timesheet!   # dates = daily submission
    reviewTimesheet(employeeId: ID!, weekStart: String!, taskId: ID!, approve: Boolean!, note: String): Int!
  }
`;