import { GraphQLError } from "graphql";
import { z } from "zod";
import { parseInput } from "../../../utils/validation";
import type { GraphQLContext } from "../../context";
import { requireAuth, requireRole } from "../../../utils/guards";

async function getCompany(ctx: GraphQLContext) {
  const company = await ctx.prisma.company.findFirst();
  if (!company) {
    throw new GraphQLError("Company is not set up", { extensions: { code: "NOT_FOUND" } });
  }
  return company;
}

const updateCompanyArgs = z.object({
  name: z.string().trim().min(1).max(150),
  legalName: z.string().trim().max(200).nullish(),
});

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
      const input = parseInput(updateCompanyArgs, args);
      const company = await getCompany(ctx);
      return ctx.prisma.company.update({
        where: { id: company.id },
        data: { name: input.name, legalName: input.legalName || null },
      });
    },
  },
};