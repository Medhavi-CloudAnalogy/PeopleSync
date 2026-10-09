export const typeDefs = `#graphql
  enum Role { SUPER_ADMIN ADMIN HR MANAGER EMPLOYEE }

  enum EmploymentType { FULL_TIME PART_TIME CONTRACT INTERN }
  enum EmploymentStatus { ACTIVE ON_NOTICE EXITED }
  enum Gender { MALE FEMALE OTHER }

  enum AttendanceStatus { PRESENT HALF_DAY ABSENT ON_LEAVE HOLIDAY WEEKEND }
  enum SessionSource { WEB REMOTE_LOGIN MANUAL REGULARIZATION }

  enum RegularizationStatus { PENDING APPROVED REJECTED CANCELLED }

  type User {
    id: ID!
    email: String!
    role: Role!
  }

  type Company {
    id: ID!
    name: String!
    legalName: String
  }

  type Department {
    id: ID!
    name: String!
    parentId: ID
    isActive: Boolean!
  }

  type Designation {
    id: ID!
    title: String!
    level: Int
    isActive: Boolean!
  }

  type Location {
    id: ID!
    name: String!
    address: String
    city: String
    country: String
    isActive: Boolean!
  }

  type DepartmentPage {
    items: [Department!]!
    total: Int!
    page: Int!
    pageSize: Int!
  }

  type DesignationPage {
    items: [Designation!]!
    total: Int!
    page: Int!
    pageSize: Int!
  }

  type LocationPage {
    items: [Location!]!
    total: Int!
    page: Int!
    pageSize: Int!
  }

  type AuditLog {
  id: ID!
  action: String!
  entity: String!
  entityId: String
  changes: String
  actorEmail: String
  createdAt: String!
}

type AuditLogPage {
  items: [AuditLog!]!
  total: Int!
  page: Int!
  pageSize: Int!
}

type Team {
  id: ID!
  name: String!
  isActive: Boolean!
  department: Department!
}

type TeamPage {
  items: [Team!]!
  total: Int!
  page: Int!
  pageSize: Int!
}



type EmployeeRef {
  id: ID!
  employeeCode: String!
  firstName: String!
  lastName: String!
}

type Anniversary {
  id: ID!
  name: String!
  years: Int!
  month: Int!
  day: Int!
}

type Employee {
  id: ID!
  employeeCode: String!
  email: String!
  firstName: String!
  lastName: String!
  status: EmploymentStatus! 
  role: Role!
  department: Department!
  designation: Designation!
  location: Location!
  team: Team
  manager: EmployeeRef
  emergencyContacts: [EmergencyContact!]! 
  bankAccount: BankAccount
  phone: String
  personalEmail: String
  dateOfBirth: String
  gender: Gender
  employmentType: EmploymentType
  joinedAt: String
  probationEndsAt: String
  exitedAt: String
}

type EmployeePage {
  items: [Employee!]!
  total: Int!
  page: Int!
  pageSize: Int!
}

type EmergencyContact {
  id: ID!
  name: String!
  relationship: String!
  phone: String!
  isPrimary: Boolean!
}


type BankAccount {
  id: ID!
  accountHolder: String!
  bankName: String!
  ifsc: String!
  accountLast4: String!
  accountNumber: String  # only for HR roles or the employee themselves; full number, not masked, on purpose — see resolver note
}

type DashboardStats {
  totalEmployees: Int!
  activeEmployees: Int!
  onNoticeEmployees: Int!
  exitedEmployees: Int!
  newJoiners: [NewJoiner!]!
  upcomingBirthdays: [Birthday!]!
  upcomingAnniversaries: [Anniversary!]!
}

type NewJoiner {
  id: ID!
  employeeCode: String!
  name: String!
  department: String!
  joinedAt: String!
}

type Birthday {
  id: ID!
  name: String!
  month: Int!
  day: Int!
}

type AttendanceSession {
  id: ID!
  clockIn: String!
  clockOut: String
  source: SessionSource!
}

type Attendance {
  id: ID!
  date: String!
  status: AttendanceStatus!
  workMinutes: Int!
  openSince: String        # clock-in time of the open session; the UI runs the live timer from this
  sessions: [AttendanceSession!]!
  employee: EmployeeRef!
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
  isDefault: Boolean!
  isActive: Boolean!
}


type RegularizationRequest {
  id: ID!
  date: String!
  clockIn: String!
  clockOut: String!
  reason: String!
  status: RegularizationStatus!
  reviewNote: String
  reviewedAt: String
  createdAt: String!
  employee: EmployeeRef!
  reviewedBy: EmployeeRef
}

type RegularizationPage {
  items: [RegularizationRequest!]!
  total: Int!
  page: Int!
  pageSize: Int!
}

input RegularizationInput {
  date: String!        # YYYY-MM-DD
  clockIn: String!     # ISO datetime with offset, e.g. 2026-10-05T09:30:00+05:30
  clockOut: String!
  reason: String!
}

input ShiftInput {
  name: String!
  startTime: String!
  endTime: String!
  graceMinutes: Int
  fullDayMinutes: Int
  halfDayMinutes: Int
}

  
input CreateEmployeeInput {
  email: String!
  firstName: String!
  lastName: String!
  phone: String
  personalEmail: String
  dateOfBirth: String
  gender: Gender
  departmentId: ID!
  designationId: ID!
  locationId: ID!
  teamId: ID
  managerId: ID
  employmentType: EmploymentType
  joinedAt: String!
  probationEndsAt: String
}

input UpdateEmployeeInput {
  firstName: String
  lastName: String
  phone: String
  personalEmail: String
  dateOfBirth: String
  gender: Gender
  departmentId: ID
  designationId: ID
  locationId: ID
  teamId: ID
  managerId: ID
  employmentType: EmploymentType
  probationEndsAt: String
}

input EmergencyContactInput {
  name: String!
  relationship: String!
  phone: String!
  isPrimary: Boolean
}

input BankAccountInput {
  accountHolder: String!
  bankName: String!
  ifsc: String!
  accountNumber: String!
}



  type Query {
    me: User!
    company: Company!
    departments(page: Int, pageSize: Int, search: String): DepartmentPage!
    designations(page: Int, pageSize: Int, search: String): DesignationPage!
    locations(page: Int, pageSize: Int, search: String): LocationPage!
    auditLogs(page: Int, pageSize: Int, search: String, entity: String): AuditLogPage!  
    teams(page: Int, pageSize: Int, search: String, departmentId: ID): TeamPage!
    employees(page: Int, pageSize: Int, search: String, departmentId: ID, status: EmploymentStatus): EmployeePage!
    employee(id: ID!): Employee
    dashboardStats: DashboardStats!
    remoteToday: [EmployeeRef!]!
    myAttendanceToday: Attendance
    attendance(page: Int, pageSize: Int, from: String, to: String, employeeId: ID, status: AttendanceStatus): AttendancePage!
    shifts: [Shift!]!
    myRegularizations(page: Int, pageSize: Int, status: RegularizationStatus): RegularizationPage!
    regularizationQueue(page: Int, pageSize: Int, status: RegularizationStatus): RegularizationPage!


  }

  type Mutation {
    updateCompany(name: String!, legalName: String): Company!
    createDepartment(name: String!, parentId: ID): Department!
    createDesignation(title: String!, level: Int): Designation!
    createLocation(name: String!, address: String, city: String, country: String): Location!
    createTeam(name: String!, departmentId: ID!): Team!
    createEmployee(input: CreateEmployeeInput!): Employee!
    updateEmployee(id: ID!, input: UpdateEmployeeInput!): Employee!
    changeEmployeeRole(id: ID!, role: Role!): Employee!
    exitEmployee(id: ID!, exitedAt: String!): Employee!
    addEmergencyContact(employeeId: ID!, input: EmergencyContactInput!): EmergencyContact!
    removeEmergencyContact(id: ID!): Boolean!
    setBankAccount(employeeId: ID!, input: BankAccountInput!): BankAccount!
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