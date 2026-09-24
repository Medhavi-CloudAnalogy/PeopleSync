import { GraphQLError } from "graphql";
import type { GraphQLContext } from "../context";
import { requireAuth, requireRole } from "../../utils/guards";

export const departmentResolvers = {
  Query: {
    departments: (_: unknown, __: unknown, ctx: GraphQLContext) => {
      requireAuth(ctx);
      return ctx.prisma.department.findMany({
        where: { isActive: true },
        orderBy: { name: "asc" },
      });
    },
  },
  Mutation: {
    createDepartment: async (
      _: unknown,
      args: { name: string; parentId?: string | null },
      ctx: GraphQLContext
    ) => {
      requireRole(ctx, "SUPER_ADMIN", "ADMIN", "HR");

      if (args.parentId) {
        const parent = await ctx.prisma.department.findUnique({ where: { id: args.parentId } });
        if (!parent) {
          throw new GraphQLError("Parent department not found", {
            extensions: { code: "BAD_USER_INPUT" },
          });
        }
      }

      try {
        return await ctx.prisma.department.create({
          data: { name: args.name.trim(), parentId: args.parentId ?? null },
        });
      } catch (e) {
        if ((e as { code?: string }).code === "P2002") {
          throw new GraphQLError("A department with that name already exists", {
            extensions: { code: "BAD_USER_INPUT" },
          });
        }
        throw e;
      }
    },
  },
};