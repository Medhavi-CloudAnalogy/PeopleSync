export const organizationTypeDefs = `#graphql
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

  extend type Query {
    departments(page: Int, pageSize: Int, search: String): DepartmentPage!
    designations(page: Int, pageSize: Int, search: String): DesignationPage!
    locations(page: Int, pageSize: Int, search: String): LocationPage!
    auditLogs(page: Int, pageSize: Int, search: String, entity: String): AuditLogPage!
    teams(page: Int, pageSize: Int, search: String, departmentId: ID): TeamPage!
  }

  extend type Mutation {
    createDepartment(name: String!, parentId: ID): Department!
    createDesignation(title: String!, level: Int): Designation!
    createLocation(name: String!, address: String, city: String, country: String): Location!
    createTeam(name: String!, departmentId: ID!): Team!
    updateDepartment(id: ID!, name: String!): Department!
    updateDesignation(id: ID!, title: String!, level: Int): Designation!
    updateLocation(id: ID!, name: String!, address: String, city: String, country: String): Location!
    updateTeam(id: ID!, name: String!, departmentId: ID!): Team!
  }
`;
