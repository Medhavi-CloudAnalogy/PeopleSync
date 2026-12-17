export const employeeTypeDefs = `#graphql
  type EmployeeRef {
    id: ID!
    employeeCode: String!
    firstName: String!
    lastName: String!
  }

  type Employee {
    id: ID!
    employeeCode: String!
    email: String!
    firstName: String!
    lastName: String!
    profilePhotoUrl: String
    hasOwnProfilePhoto: Boolean!
    status: EmploymentStatus!
    role: Role!
    department: Department!
    designation: Designation!
    location: Location!
    team: Team
    manager: EmployeeRef
    secondaryManager: EmployeeRef
    secondLevelManager: EmployeeRef
    costCentre: CostCentre
    businessUnit: BusinessUnit
    profileDetails: EmployeeProfileDetails!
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
    accountNumber: String # only for HR roles or the employee themselves; full number, not masked, on purpose — see resolver note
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
    secondaryManagerId: ID
    costCentreId: ID
    businessUnitId: ID
    employmentType: EmploymentType
    joinedAt: String!
    probationEndsAt: String
  }

  input UpdateEmployeeInput {
    firstName: String
    lastName: String
    middleName: String
    displayName: String
    phone: String
    personalEmail: String
    dateOfBirth: String
    gender: Gender
    departmentId: ID
    designationId: ID
    locationId: ID
    teamId: ID
    managerId: ID
    secondaryManagerId: ID
    costCentreId: ID
    businessUnitId: ID
    employmentType: EmploymentType
    probationEndsAt: String
    effectiveAt: String
    reason: String
    jobDetails: EmployeeJobProfileDetailsInput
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

  extend type Query {
    employees(page: Int, pageSize: Int, search: String, departmentId: ID, status: EmploymentStatus): EmployeePage!
    employee(id: ID!): Employee
  }

  extend type Mutation {
    createEmployee(input: CreateEmployeeInput!): Employee!
    updateEmployee(id: ID!, input: UpdateEmployeeInput!): Employee!
    changeEmployeeRole(id: ID!, role: Role!): Employee!
    exitEmployee(id: ID!, exitedAt: String!): Employee!
    addEmergencyContact(employeeId: ID!, input: EmergencyContactInput!): EmergencyContact!
    updateEmergencyContact(id: ID!, input: EmergencyContactInput!): EmergencyContact!
    removeEmergencyContact(id: ID!): Boolean!
    setBankAccount(employeeId: ID!, input: BankAccountInput!): BankAccount!
  }
`;
