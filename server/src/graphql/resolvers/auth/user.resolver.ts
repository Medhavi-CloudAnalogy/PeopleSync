import type { Prisma, User } from "@prisma/client";
import type { GraphQLContext } from "../../context";
import type { Resolvers } from "../../generated/types";
import { requireAuth } from "../../../utils/guards";
import { profilePhotoUrl } from "../../../utils/profile-photo-storage";

const employeeProfileSelect = {
  id: true,
  firstName: true,
  lastName: true,
  profilePhotoKey: true,
} satisfies Prisma.EmployeeSelect;

type EmployeeProfile = Prisma.EmployeeGetPayload<{ select: typeof employeeProfileSelect }> & {
  fullName: string;
};
type UserParent = Pick<User, "id">;

export const userResolvers = {
  User: {
    employee: async (user: UserParent, _args: unknown, ctx: GraphQLContext): Promise<EmployeeProfile | null> => {
      if (ctx.user?.id !== user.id) return null;
      const employee = await ctx.prisma.employee.findUnique({
        where: { userId: user.id },
        select: employeeProfileSelect,
      });
      if (!employee) return null;
      return { ...employee, fullName: `${employee.firstName} ${employee.lastName}`.trim() };
    },
  },
  Query: {
    me: (_parent: unknown, _args: unknown, ctx: GraphQLContext) => requireAuth(ctx),
  },
  EmployeeProfile: {
    profilePhotoUrl: (employee: { id: string; profilePhotoKey?: string | null }) => profilePhotoUrl(employee.profilePhotoKey),
    fullName: (employee: { firstName: string; lastName: string }) =>
      `${employee.firstName} ${employee.lastName}`.trim(),
  },
} satisfies Resolvers;
