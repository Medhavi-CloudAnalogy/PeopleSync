import { GraphQLError } from "graphql";
import type { GraphQLContext } from "../../context";
import { requireAuth, requireRole } from "../../../utils/guards";

async function getCompany(ctx: GraphQLContext) {
  const company = await ctx.prisma.company.findFirst();
  if (!company) {
    throw new GraphQLError("Company is not set up", { extensions: { code: "NOT_FOUND" } });
  }
  return company;
}

export const companyResolvers = {
  Query: {
    company: async (_: unknown, __: unknown, ctx: GraphQLContext) => {
      requireAuth(ctx);
      return getCompany(ctx);
    },
  },
  Mutation: {
    updateCompany: async (
      _: unknown,
      args: { name: string; legalName?: string | null },
      ctx: GraphQLContext
    ) => {
      requireRole(ctx, "SUPER_ADMIN", "ADMIN");
      const company = await getCompany(ctx);
      return ctx.prisma.company.update({
        where: { id: company.id },
        data: { name: args.name.trim(), legalName: args.legalName?.trim() || null },
      });
    },
  },
};