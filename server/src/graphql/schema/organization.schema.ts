export const organizationTypeDefs = `#graphql
  type Department {
    id: ID!
    name: String!
    parentId: ID
    headId: ID
    isActive: Boolean!
    employeeCount: Int!
    children: [Department!]!
  }

  type Designation {
    id: ID!
    title: String!
    level: Int
    grade: String
    isActive: Boolean!
    employeeCount: Int!
  }

  type Location {
    id: ID!
    name: String!
    address: String
    city: String
    country: String
    isActive: Boolean!
    employeeCount: Int!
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
    leadId: ID
    employeeCount: Int!
  }

  type TeamPage {
    items: [Team!]!
    total: Int!
    page: Int!
    pageSize: Int!
  }

  type CostCentre {
    id: ID!
    name: String!
    code: String!
    isActive: Boolean!
    employeeCount: Int!
  }

  type CostCentrePage { items: [CostCentre!]!, total: Int!, page: Int!, pageSize: Int! }

  type BusinessUnit {
    id: ID!
    name: String!
    code: String!
    isActive: Boolean!
    employeeCount: Int!
  }

  type BusinessUnitPage { items: [BusinessUnit!]!, total: Int!, page: Int!, pageSize: Int! }

  type OrganizationHistoryEntry {
    id: ID!
    employeeId: ID!
    field: String!
    oldValue: String
    newValue: String
    effectiveAt: String!
    reason: String
    changedBy: String!
    createdAt: String!
    eventType: String!
    title: String!
    description: String!
  }

  type OrganizationStat {
    id: ID!
    label: String!
    count: Int!
  }

  type OrganizationStats {
    totalActiveEmployees: Int!
    byDepartment: [OrganizationStat!]!
    byDesignation: [OrganizationStat!]!
    byLocation: [OrganizationStat!]!
    byTeam: [OrganizationStat!]!
    byEmploymentType: [OrganizationStat!]!
    byStatus: [OrganizationStat!]!
    byBusinessUnit: [OrganizationStat!]!
    byCostCentre: [OrganizationStat!]!
  }

  input OrganizationAssignmentInput {
    employeeId: ID!
    departmentId: ID
    designationId: ID
    locationId: ID
    teamId: ID
    managerId: ID
    secondaryManagerId: ID
    costCentreId: ID
    businessUnitId: ID
    effectiveAt: String
    reason: String
  }

  extend type Query {
    departments(page: Int, pageSize: Int, search: String, isActive: Boolean, sort: String): DepartmentPage!
    designations(page: Int, pageSize: Int, search: String, isActive: Boolean, sort: String): DesignationPage!
    locations(page: Int, pageSize: Int, search: String, isActive: Boolean, sort: String): LocationPage!
    auditLogs(page: Int, pageSize: Int, search: String, entity: String): AuditLogPage!
    teams(page: Int, pageSize: Int, search: String, departmentId: ID, isActive: Boolean, sort: String): TeamPage!
    costCentres(page: Int, pageSize: Int, search: String, isActive: Boolean, sort: String): CostCentrePage!
    businessUnits(page: Int, pageSize: Int, search: String, isActive: Boolean, sort: String): BusinessUnitPage!
    employeeOrganizationHistory(employeeId: ID!): [OrganizationHistoryEntry!]!
    organizationStats: OrganizationStats!
  }

  extend type Mutation {
    createDepartment(name: String!, parentId: ID, headId: ID): Department!
    createDesignation(title: String!, level: Int, grade: String): Designation!
    createLocation(name: String!, address: String, city: String, country: String): Location!
    createTeam(name: String!, departmentId: ID!, leadId: ID): Team!
    createCostCentre(name: String!, code: String!): CostCentre!
    createBusinessUnit(name: String!, code: String!): BusinessUnit!
    updateDepartment(id: ID!, name: String!, parentId: ID, headId: ID): Department!
    updateDesignation(id: ID!, title: String!, level: Int, grade: String): Designation!
    updateLocation(id: ID!, name: String!, address: String, city: String, country: String): Location!
    updateTeam(id: ID!, name: String!, departmentId: ID!, leadId: ID): Team!
    updateCostCentre(id: ID!, name: String!, code: String!): CostCentre!
    updateBusinessUnit(id: ID!, name: String!, code: String!): BusinessUnit!
    setOrganizationUnitActive(entity: String!, id: ID!, isActive: Boolean!): Boolean!
    assignEmployeeOrganization(input: OrganizationAssignmentInput!): Employee!
    bulkAssignEmployeeOrganization(inputs: [OrganizationAssignmentInput!]!): Int!
    reassignManager(employeeId: ID!, managerId: ID, secondaryManagerId: ID, effectiveAt: String, reason: String): Employee!
  }
`;
