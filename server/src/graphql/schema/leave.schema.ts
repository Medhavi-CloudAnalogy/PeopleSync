export const leaveTypeDefs = `#graphql
  enum LeaveStatus { PENDING APPROVED REJECTED CANCELLED }
  enum HalfDayPart { FIRST_HALF SECOND_HALF }
  enum LeaveAccrual { UPFRONT MONTHLY }
  enum LeaveDecision { APPROVE REJECT }
  enum LeaveCalendarScope { MINE TEAM ORG }
  enum LeaveCalendarGroup { TRAINEE PERMANENT }

  type LeaveType {
    id: ID!
    name: String!
    code: String!
    description: String
    annualQuota: Float!
    isPaid: Boolean!
    isUnlimited: Boolean!
    accrual: LeaveAccrual!
    carryForward: Boolean!
    maxCarryForward: Float
    allowHalfDay: Boolean!
    maxConsecutiveDays: Int
    minNoticeDays: Int!
    backdatedLimitDays: Int
    applicableGender: Gender
    isActive: Boolean!
  }

  type LeaveEmployee {
    id: ID!
    employeeCode: String!
    firstName: String!
    lastName: String!
  }

  type LeaveBalance {
    id: ID!
    leaveType: LeaveType!
    year: Int!
    annualQuota: Float!
    accruedSoFar: Float!
    allocated: Float!
    carriedOver: Float!
    used: Float!
    pending: Float!
    available: Float!
  }

  type LeaveRequest {
    id: ID!
    leaveType: LeaveType!
    fromDate: String!
    toDate: String!
    halfDay: HalfDayPart
    days: Float!
    reason: String!
    status: LeaveStatus!
    reviewNote: String
    reviewedAt: String
    createdAt: String!
    employee: LeaveEmployee!
    reviewedBy: LeaveEmployee
    cancelledAt: String
    cancelReason: String
  }

  type LeaveRequestPage {
    items: [LeaveRequest!]!
    total: Int!
    page: Int!
    pageSize: Int!
  }

  type LeaveRequestList {
    items: [LeaveRequest!]!
    total: Int!
    page: Int!
    pageSize: Int!
  }

  type LeaveCalendarDay {
    id: ID!
    year: Int!
    date: String!
    name: String!
    group: LeaveCalendarGroup!
  }

  type LeaveCalendarEmployee {
    id: ID!
    employeeCode: String!
    firstName: String!
    lastName: String!
    group: LeaveCalendarGroup!
  }

  type OnLeaveToday {
    employee: EmployeeRef!
    leaveType: String!
    halfDay: HalfDayPart
  }

  input LeaveTypeInput {
    name: String!
    code: String!
    description: String
    annualQuota: Float!
    isPaid: Boolean
    isUnlimited: Boolean
    accrual: LeaveAccrual
    carryForward: Boolean
    maxCarryForward: Float
    allowHalfDay: Boolean
    maxConsecutiveDays: Int
    minNoticeDays: Int
    backdatedLimitDays: Int
    applicableGender: Gender
    isActive: Boolean
  }

  input LeaveTypeUpdateInput {
    name: String
    code: String
    description: String
    annualQuota: Float
    isPaid: Boolean
    isUnlimited: Boolean
    accrual: LeaveAccrual
    carryForward: Boolean
    maxCarryForward: Float
    allowHalfDay: Boolean
    maxConsecutiveDays: Int
    minNoticeDays: Int
    backdatedLimitDays: Int
    applicableGender: Gender
    isActive: Boolean
  }

  input ApplyLeaveInput {
    leaveTypeId: ID!
    fromDate: String! # YYYY-MM-DD
    toDate: String!
    halfDay: HalfDayPart
    reason: String!
  }

  input AdjustLeaveBalanceInput {
    employeeId: ID!
    leaveTypeId: ID!
    year: Int!
    days: Float!
    reason: String!
  }

  input LeaveCalendarDayInput {
    year: Int!
    date: String!
    name: String!
    group: LeaveCalendarGroup!
  }

  extend type Query {
    leaveRequest(id: ID!): LeaveRequest!
    leaveTypes(includeInactive: Boolean): [LeaveType!]!
    myLeaveGender: Gender
    myLeaveBalances(year: Int): [LeaveBalance!]!
    employeeLeaveBalances(employeeId: ID!, year: Int): [LeaveBalance!]!
    myLeaveRequests(page: Int, pageSize: Int, search: String, status: LeaveStatus, year: Int): LeaveRequestList!
    pendingLeaveApprovals(page: Int, pageSize: Int, search: String): LeaveRequestList!
    leaveQueue(page: Int, pageSize: Int, status: LeaveStatus): LeaveRequestPage!
    leaveCalendar(from: String!, to: String!, scope: LeaveCalendarScope): [LeaveRequest!]!
    myLeaveCalendarGroup: LeaveCalendarGroup!
    leaveCalendarDays(year: Int!, group: LeaveCalendarGroup): [LeaveCalendarDay!]!
    leaveCalendarEmployees(search: String): [LeaveCalendarEmployee!]!
    onLeaveToday: [OnLeaveToday!]!
    pendingApprovalsCount: Int!
  }

  extend type Mutation {
    createLeaveType(input: LeaveTypeInput!): LeaveType!
    updateLeaveType(id: ID!, input: LeaveTypeUpdateInput!): LeaveType!
    setLeaveTypeActive(id: ID!, isActive: Boolean!): LeaveType!
    allocateLeaveBalances(year: Int!): Int!
    applyLeave(input: ApplyLeaveInput!): LeaveRequest!
    cancelLeave(id: ID!, reason: String): LeaveRequest!
    reviewLeave(id: ID!, decision: LeaveDecision, approve: Boolean, note: String): LeaveRequest!
    adjustLeaveBalance(input: AdjustLeaveBalanceInput!): LeaveBalance!
    saveLeaveCalendarDay(id: ID, input: LeaveCalendarDayInput!): LeaveCalendarDay!
    deleteLeaveCalendarDay(id: ID!): Boolean!
    setEmployeeLeaveCalendarGroup(employeeId: ID!, group: LeaveCalendarGroup!): LeaveCalendarEmployee!
  }
`;
