export const directoryTypeDefs = `#graphql
  enum DirectorySortField { NAME CODE JOINED_AT }
  enum DirectorySortDirection { ASC DESC }

  type DirectoryPerson {
    id: ID!
    employeeCode: String!
    firstName: String!
    lastName: String!
    fullName: String!
    designation: String!
  }

  type DirectoryEmployee {
    id: ID!
    employeeCode: String!
    firstName: String!
    lastName: String!
    fullName: String!
    workEmail: String!
    phone: String
    designation: String!
    department: String!
    team: String
    businessUnit: String
    costCentre: String
    location: String!
    employmentType: EmploymentType!
    status: EmploymentStatus!
    joinedAt: String!
    manager: DirectoryPerson
    reportsCount: Int!
    secondaryManager: DirectoryPerson
  }

  type DirectoryPage { items: [DirectoryEmployee!]!, total: Int!, page: Int!, pageSize: Int! }
  type OrgNode { employee: DirectoryEmployee!, reportsCount: Int!, children: [OrgNode!]! }
  type TeamCalendarAttendance {
    employeeId: ID!
    date: String!
    status: AttendanceStatus!
    onTime: Boolean
    remoteClockIn: Boolean!
    clockedIn: Boolean!
  }
  type TeamLeavePeriod {
    employeeId: ID!
    fromDate: String!
    toDate: String!
    leaveType: String!
    isPaid: Boolean!
  }
  type TeamCalendarHoliday {
    employeeId: ID!
    date: String!
    name: String!
  }
  type MyTeamSummary {
    viewerId: ID!
    today: String!
    month: String!
    teamName: String
    departmentName: String!
    members: [DirectoryEmployee!]!
    attendance: [TeamCalendarAttendance!]!
    approvedLeaves: [TeamLeavePeriod!]!
    holidays: [TeamCalendarHoliday!]!
  }

  extend type Query {
    employeeDirectory(
      page: Int, pageSize: Int, search: String
      departmentId: ID, designationId: ID, locationId: ID, teamId: ID, managerId: ID
      businessUnitId: ID, costCentreId: ID
      status: EmploymentStatus, employmentType: EmploymentType
      sortBy: DirectorySortField, sortDir: DirectorySortDirection
    ): DirectoryPage!
    employeeCard(employeeId: ID!): DirectoryEmployee
    myManager: DirectoryEmployee
    reportingChain(employeeId: ID): [DirectoryEmployee!]!
    directReports(employeeId: ID, page: Int, pageSize: Int, search: String): DirectoryPage!
    myTeamSummary(month: String!): MyTeamSummary!
    orgTree(
      rootId: ID, depth: Int
      departmentId: ID, locationId: ID, teamId: ID
    ): [OrgNode!]!
  }
`;