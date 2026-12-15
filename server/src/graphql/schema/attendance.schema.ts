export const attendanceTypeDefs = `#graphql
  enum AttendanceStatus { PRESENT HALF_DAY ABSENT ON_LEAVE HOLIDAY WEEKEND }
  enum SessionSource { WEB REMOTE_LOGIN MANUAL REGULARIZATION }
  enum RegularizationStatus { PENDING APPROVED REJECTED CANCELLED }

  type AttendanceSession {
    id: ID!
    clockIn: String!
    clockOut: String
    source: SessionSource!
  }

  enum EmployeeClockStatus {
    CLOCKED_IN
    REMOTE_CLOCKED_IN
    CLOCKED_OUT
    NOT_IN_YET
  }

  type Attendance {
    id: ID!
    date: String!
    status: AttendanceStatus!
    workMinutes: Int!
    grossMinutes: Int!
    effectiveMinutes: Int!
    breakMinutes: Int!
    arrival: Arrival
    shift: Shift
    openSince: String # clock-in time of the open session; the UI runs the live timer from this
    sessions: [AttendanceSession!]!
    employee: EmployeeRef!
  }

  type Arrival {
    onTime: Boolean!
    lateSeconds: Int!
  }

  type AttendancePage {
    items: [Attendance!]!
    total: Int!
    page: Int!
    pageSize: Int!
  }

  type Shift {
    id: ID!
    name: String!
    startTime: String!
    endTime: String!
    graceMinutes: Int!
    fullDayMinutes: Int!
    halfDayMinutes: Int!
    breakMinutes: Int!
    isDefault: Boolean!
    isActive: Boolean!
  }

  type RegularizationRequest {
    id: ID!
    date: String!
    clockIn: String!
    clockOut: String!
    entries: [RegularizationEntry!]!
    reason: String!
    status: RegularizationStatus!
    reviewNote: String
    reviewedAt: String
    createdAt: String!
    employee: EmployeeRef!
    reviewedBy: EmployeeRef
  }

  type RegularizationEntry {
    clockIn: String!
    clockOut: String!
  }

  type RegularizationBalance {
    limit: Int!
    used: Int!
    remaining: Int!
  }

  type RegularizationPage {
    items: [RegularizationRequest!]!
    total: Int!
    page: Int!
    pageSize: Int!
  }

  input RegularizationEntryInput {
    clockIn: String! # ISO datetime with offset, e.g. 2026-10-05T09:30:00+05:30
    clockOut: String!
  }

  input RegularizationInput {
    date: String! # YYYY-MM-DD
    entries: [RegularizationEntryInput!]!
    reason: String!
  }

  input ShiftInput {
    name: String!
    startTime: String!
    endTime: String!
    graceMinutes: Int
    fullDayMinutes: Int
    halfDayMinutes: Int
    breakMinutes: Int
  }

  enum LogDayKind { WORKDAY WEEKLY_OFF LEAVE NO_RECORD }
  enum StatsPeriod { LAST_WEEK LAST_MONTH LAST_30_DAYS THIS_MONTH CUSTOM_RANGE }

  type LogLeave {
    leaveType: String!
    halfDay: HalfDayPart
  }

  type AttendanceLogDay {
    date: String!
    kind: LogDayKind!
    attendance: Attendance
    leave: LogLeave
    regularizationStatus: RegularizationStatus
  }

  type AttendanceStatBlock {
    avgMinutesPerDay: Int!
    onTimePercent: Int!
  }

  type AttendanceStats {
    me: AttendanceStatBlock!
    team: AttendanceStatBlock!
  }

  extend type Query {
    myAttendanceToday: Attendance
    employeeClockStatus(employeeId: ID!): EmployeeClockStatus!
    attendance(page: Int, pageSize: Int, from: String, to: String, employeeId: ID, status: AttendanceStatus): AttendancePage!
    myAttendanceLog(from: String!, to: String!): [AttendanceLogDay!]!
    attendanceStats(period: StatsPeriod!, from: String, to: String): AttendanceStats!
    shifts: [Shift!]!
    myRegularizations(page: Int, pageSize: Int, status: RegularizationStatus): RegularizationPage!
    myRegularizationBalance: RegularizationBalance!
    regularizationQueue(page: Int, pageSize: Int, status: RegularizationStatus): RegularizationPage!
  }

  extend type Mutation {
    clockIn(remote: Boolean): Attendance!
    clockOut: Attendance!
    createShift(input: ShiftInput!): Shift!
    updateShift(id: ID!, input: ShiftInput!): Shift!
    setDefaultShift(id: ID!): Shift!
    setShiftActive(id: ID!, isActive: Boolean!): Shift!
    assignShift(employeeId: ID!, shiftId: ID): Boolean!
    requestRegularization(input: RegularizationInput!): RegularizationRequest!
    cancelRegularization(id: ID!): RegularizationRequest!
    reviewRegularization(id: ID!, approve: Boolean!, note: String): RegularizationRequest!
  }
`;
