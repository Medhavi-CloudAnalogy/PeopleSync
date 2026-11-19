import type { GraphQLContext } from "../../context";
import { requireAuth } from "../../../utils/guards";

export const userResolvers = {
  Query: {
    me: (_parent: unknown, _args: unknown, ctx: GraphQLContext) => requireAuth(ctx),
  },
  User: {
    employee: async (user: { id: string }, _args: unknown, ctx: GraphQLContext) =>
      ctx.prisma.employee.findUnique({
        where: { userId: user.id },
        select: { id: true, firstName: true, lastName: true },
      }),
  },
  EmployeeProfile: {
    fullName: (employee: { firstName: string; lastName: string }) =>
      `${employee.firstName} ${employee.lastName}`.trim(),
  },
};