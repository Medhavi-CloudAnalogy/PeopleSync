export const projectTypeDefs = `#graphql
  enum ProjectStatus { ACTIVE ON_HOLD CLOSED }
  enum ProjectRole { MANAGER MEMBER }
  enum TaskKind { BILLABLE NON_BILLABLE LEARNING }

  type ProjectTask {
    id: ID!
    code: String!
    name: String!
    kind: TaskKind!
    isActive: Boolean!
  }

  type ProjectMember {
    id: ID!
    role: ProjectRole!
    employee: EmployeeRef!
  }

  type Project {
    id: ID!
    code: String!
    name: String!
    clientName: String
    status: ProjectStatus!
    startsOn: String
    endsOn: String
    members: [ProjectMember!]!
    tasks: [ProjectTask!]!
    createdAt: String!
    updatedAt: String!
    createdBy: String
    updatedBy: String
  }

  type ProjectPage {
    items: [Project!]!
    total: Int!
    page: Int!
    pageSize: Int!
  }

  input ProjectInput {
    code: String!
    name: String!
    clientName: String
    startsOn: String
    endsOn: String
  }

  input ProjectTaskInput {
    name: String!
    kind: TaskKind
  }

  type AllocatedProject {
    id: ID!
    code: String!
    name: String!
    clientName: String
    role: ProjectRole!
    status: ProjectStatus!
    managers: [EmployeeRef!]!
    startsOn: String
    endsOn: String
    tasks: [ProjectTask!]!
  }

  extend type Query {
    myAllocatedProjects(search: String): [AllocatedProject!]!
    projects(page: Int, pageSize: Int, search: String, status: ProjectStatus): ProjectPage!
    project(id: ID!): Project
  }

  extend type Mutation {
    createProject(input: ProjectInput!): Project!
    updateProject(id: ID!, input: ProjectInput!): Project!
    setProjectStatus(id: ID!, status: ProjectStatus!): Project!
    setProjectMember(projectId: ID!, employeeId: ID!, role: ProjectRole): Project!
    removeProjectMember(projectId: ID!, employeeId: ID!): Project!
    createProjectTask(projectId: ID!, input: ProjectTaskInput!): Project!
    updateProjectTask(id: ID!, input: ProjectTaskInput!): Project!
    setProjectTaskActive(id: ID!, isActive: Boolean!): Project!
  }
`;