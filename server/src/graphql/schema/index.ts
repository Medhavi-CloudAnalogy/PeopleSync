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

  type Query {
    me: User!
    company: Company!
    departments: [Department!]!
  }

  type Mutation {
    updateCompany(name: String!, legalName: String): Company!
    createDepartment(name: String!, parentId: ID): Department!
  }
`;