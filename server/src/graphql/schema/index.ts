export const typeDefs = `#graphql
  enum Role {
    SUPER_ADMIN
    ADMIN
    HR
    MANAGER
    EMPLOYEE
  }

  type User {
    id: ID!
    email: String!
    role: Role!
  }

  type Query {
    me: User!
  }
`;