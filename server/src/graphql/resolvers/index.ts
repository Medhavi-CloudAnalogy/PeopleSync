import { userResolvers } from "./user.resolver";
import { companyResolvers } from "./company.resolver";
import { departmentResolvers } from "./department.resolver";
import { designationResolvers } from "./designation.resolver";
import { locationResolvers } from "./location.resolver";
import {auditResolvers} from "./audit.resolver";
import { teamResolvers } from "./team.resolver";

export const resolvers = {
  Query: {
    ...userResolvers.Query,
    ...companyResolvers.Query,
    ...departmentResolvers.Query,
    ...designationResolvers.Query,
    ...locationResolvers.Query,
    ...auditResolvers.Query,
    ...teamResolvers.Query,
  },
  Mutation: {
    ...companyResolvers.Mutation,
    ...departmentResolvers.Mutation,
    ...designationResolvers.Mutation,
    ...locationResolvers.Mutation,
    ...teamResolvers.Mutation,
  },
};