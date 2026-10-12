export const leaveTypeDefs = `#graphql
  enum LeaveStatus { PENDING APPROVED REJECTED CANCELLED }
  enum HalfDayPart { FIRST_HALF SECOND_HALF }

  type LeaveType {
    id: ID!
    name: String!
    code: String!
    annualQuota: Float!
    isPaid: Boolean!
    carryForward: Boolean!
    maxCarryForward: Float
    isActive: Boolean!
  }

  type LeaveBalance {
    id: ID!
    leaveType: LeaveType!
    year: Int!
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
    employee: EmployeeRef!
    reviewedBy: EmployeeRef
  }

  type LeaveRequestPage {
    items: [LeaveRequest!]!
    total: Int!
    page: Int!
    pageSize: Int!
  }

  type OnLeaveToday {
    employee: EmployeeRef!
    leaveType: String!
    halfDay: HalfDayPart
  }

  input LeaveTypeInput {
    name: String!
    code: String!
    annualQuota: Float!
    isPaid: Boolean
    carryForward: Boolean
    maxCarryForward: Float
  }

  input ApplyLeaveInput {
    leaveTypeId: ID!
    fromDate: String! # YYYY-MM-DD
    toDate: String!
    halfDay: HalfDayPart
    reason: String!
  }

  extend type Query {
    leaveTypes: [LeaveType!]!
    myLeaveBalances(year: Int): [LeaveBalance!]!
    myLeaveRequests(page: Int, pageSize: Int, status: LeaveStatus): LeaveRequestPage!
    leaveQueue(page: Int, pageSize: Int, status: LeaveStatus): LeaveRequestPage!
    leaveCalendar(from: String!, to: String!): [LeaveRequest!]!
    onLeaveToday: [OnLeaveToday!]!
    pendingApprovalsCount: Int!
  }

  extend type Mutation {
    createLeaveType(input: LeaveTypeInput!): LeaveType!
    updateLeaveType(id: ID!, input: LeaveTypeInput!): LeaveType!
    setLeaveTypeActive(id: ID!, isActive: Boolean!): LeaveType!
    allocateLeaveBalances(year: Int!): Int!
    applyLeave(input: ApplyLeaveInput!): LeaveRequest!
    cancelLeave(id: ID!): LeaveRequest!
    reviewLeave(id: ID!, approve: Boolean!, note: String): LeaveRequest!
  }
`;
