import { userResolvers } from "./user.resolver";
import { companyResolvers } from "./company.resolver";
import { departmentResolvers } from "./department.resolver";

export const resolvers = {
  Query: {
    ...userResolvers.Query,
    ...companyResolvers.Query,
    ...departmentResolvers.Query,
  },
  Mutation: {
    ...companyResolvers.Mutation,
    ...departmentResolvers.Mutation,
  },
};