export const typeDefs = `#graphql
  enum Role { SUPER_ADMIN ADMIN HR MANAGER EMPLOYEE }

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


  type Query {
    me: User!
    company: Company!
    departments(page: Int, pageSize: Int, search: String): DepartmentPage!
    designations(page: Int, pageSize: Int, search: String): DesignationPage!
    locations(page: Int, pageSize: Int, search: String): LocationPage!
    auditLogs(page: Int, pageSize: Int, search: String): AuditLogPage!
    teams(page: Int, pageSize: Int, search: String): TeamPage!
  }

  type Mutation {
    updateCompany(name: String!, legalName: String): Company!
    createDepartment(name: String!, parentId: ID): Department!
    createDesignation(title: String!, level: Int): Designation!
    createLocation(name: String!, address: String, city: String, country: String): Location!
    createTeam(name: String!, departmentId: ID!): Team!
  }
`;