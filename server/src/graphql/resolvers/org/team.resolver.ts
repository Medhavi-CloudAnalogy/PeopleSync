import { z } from "zod";
import { GraphQLError } from "graphql";
import type { Prisma } from "@prisma/client";
import type { GraphQLContext } from "../../context";
import { requireAuth, requireRole } from "../../../utils/guards";
import { parseInput, pageInput } from "../../../utils/validation";
import { writeAudit } from "../../../utils/audit";

const teamsInput = pageInput.extend({
  departmentId: z.string().min(1).max(50).nullish().transform((v) => v || undefined),
});

const createTeamInput = z.object({
  name: z.string().trim().min(2).max(100),
  departmentId: z.string().min(1).max(50),
});

const updateTeamInput = createTeamInput.extend({ id: z.string().min(1).max(50) });

export const teamResolvers = {
  Query: {
    teams: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      requireAuth(ctx);
      const { page, pageSize, search, departmentId } = parseInput(teamsInput, args);

      const where: Prisma.TeamWhereInput = {
        isActive: true,
        ...(departmentId && { departmentId }),
        ...(search && { name: { contains: search, mode: "insensitive" } }),
      };

      const [items, total] = await ctx.prisma.$transaction([
        ctx.prisma.team.findMany({
          where,
          orderBy: [{ department: { name: "asc" } }, { name: "asc" }],
          skip: (page - 1) * pageSize,
          take: pageSize,
          include: { department: true },
        }),
        ctx.prisma.team.count({ where }),
      ]);

      return { items, total, page, pageSize };
    },
  },
  Mutation: {
    updateTeam: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      const actor = requireRole(ctx, "SUPER_ADMIN", "ADMIN", "HR");
      const input = parseInput(updateTeamInput, args);

      const [existing, department] = await Promise.all([
        ctx.prisma.team.findFirst({ where: { id: input.id, isActive: true } }),
        ctx.prisma.department.findFirst({ where: { id: input.departmentId, isActive: true } }),
      ]);
      if (!existing) {
        throw new GraphQLError("Team not found", { extensions: { code: "BAD_USER_INPUT" } });
      }
      if (!department) {
        throw new GraphQLError("Department not found", { extensions: { code: "BAD_USER_INPUT" } });
      }

      try {
        return await ctx.prisma.$transaction(async (tx) => {
          const team = await tx.team.update({
            where: { id: input.id },
            data: { name: input.name, departmentId: input.departmentId },
            include: { department: true },
          });
          await writeAudit(tx, actor.id, {
            action: "team.update",
            entity: "Team",
            entityId: team.id,
            changes: {
              name: { from: existing.name, to: team.name },
              departmentId: { from: existing.departmentId, to: team.departmentId },
            },
          });
          return team;
        });
      } catch (e) {
        if ((e as { code?: string }).code === "P2002") {
          throw new GraphQLError("That department already has a team with this name", {
            extensions: { code: "BAD_USER_INPUT" },
          });
        }
        throw e;
      }
    },
    createTeam: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      const actor = requireRole(ctx, "SUPER_ADMIN", "ADMIN", "HR");
      const input = parseInput(createTeamInput, args);

      const department = await ctx.prisma.department.findFirst({
        where: { id: input.departmentId, isActive: true },
      });
      if (!department) {
        throw new GraphQLError("Department not found", {
          extensions: { code: "BAD_USER_INPUT" },
        });
      }

      try {
        return await ctx.prisma.$transaction(async (tx) => {
          const team = await tx.team.create({
            data: { name: input.name, departmentId: input.departmentId },
            include: { department: true },
          });
          await writeAudit(tx, actor.id, {
            action: "team.create",
            entity: "Team",
            entityId: team.id,
            changes: { name: team.name, departmentId: team.departmentId },
          });
          return team;
        });
      } catch (e) {
        if ((e as { code?: string }).code === "P2002") {
          throw new GraphQLError("That department already has a team with this name", {
            extensions: { code: "BAD_USER_INPUT" },
          });
        }
        throw e;
      }
    },
  },
};