export const commonTypeDefs = `#graphql
  enum Role { SUPER_ADMIN ADMIN HR MANAGER EMPLOYEE }

  enum EmploymentType { FULL_TIME PART_TIME CONTRACT INTERN }
  enum EmploymentStatus { ACTIVE ON_NOTICE EXITED }
  enum Gender { MALE FEMALE OTHER }

  type EmployeeProfile {
    id: ID!
    firstName: String!
    lastName: String!
    fullName: String!
    profilePhotoUrl: String
  }

  type User {
    id: ID!
    email: String!
    role: Role!
    employee: EmployeeProfile
  }

  type Company {
    id: ID!
    name: String!
    legalName: String
  }

  type Query {
    me: User!
    company: Company!
  }

  type Mutation {
    updateCompany(name: String!, legalName: String): Company!
  }
`;
