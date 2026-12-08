export const dashboardTypeDefs = `#graphql
  type Anniversary {
    id: ID!
    name: String!
    years: Int!
    month: Int!
    day: Int!
  }

  type DashboardStats {
    today: String!
    totalEmployees: Int!
    activeEmployees: Int!
    onNoticeEmployees: Int!
    exitedEmployees: Int!
    presentToday: Int!
    onLeaveToday: Int!
    pendingApprovals: Int!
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

  extend type Query {
    dashboardStats: DashboardStats!
    remoteToday: [EmployeeRef!]!
  }
`;
