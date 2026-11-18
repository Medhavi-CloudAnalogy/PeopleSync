import { z } from "zod";
import { GraphQLError } from "graphql";
import type { Prisma } from "@prisma/client";
import type { GraphQLContext } from "../../context";
import { requireAuth, requireRole } from "../../../utils/guards";
import { parseInput, pageInput } from "../../../utils/validation";
import { writeAudit } from "../../../utils/audit";

const teamsInput = pageInput.extend({
  departmentId: z.string().min(1).max(50).nullish().transform((v) => v || undefined),
  isActive: z.boolean().nullish(),
  sort: z.enum(["name_asc", "name_desc", "created_desc"]).nullish(),
});

const createTeamInput = z.object({
  name: z.string().trim().min(2).max(100),
  departmentId: z.string().min(1).max(50),
  leadId: z.string().min(1).max(50).nullish(),
});

const updateTeamInput = createTeamInput.extend({ id: z.string().min(1).max(50) });

export const teamResolvers = {
  Query: {
    teams: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      requireAuth(ctx);
      const { page, pageSize, search, departmentId, isActive, sort } = parseInput(teamsInput, args);

      const where: Prisma.TeamWhereInput = {
        isActive: isActive ?? true,
        ...(departmentId && { departmentId }),
        ...(search && { name: { contains: search, mode: "insensitive" } }),
      };

      const [items, total] = await ctx.prisma.$transaction([
        ctx.prisma.team.findMany({
          where,
          orderBy: sort === "created_desc"
            ? [{ createdAt: "desc" }]
            : [{ department: { name: sort === "name_desc" ? "desc" : "asc" } }, { name: sort === "name_desc" ? "desc" : "asc" }],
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
      if (input.leadId) {
        const lead = await ctx.prisma.employee.findFirst({ where: { id: input.leadId, status: { not: "EXITED" }, departmentId: input.departmentId } });
        if (!lead) throw new GraphQLError("Team lead must be an active employee in this department", { extensions: { code: "BAD_USER_INPUT" } });
      }

      try {
        return await ctx.prisma.$transaction(async (tx) => {
          const team = await tx.team.update({
            where: { id: input.id },
            data: {
              name: input.name,
              departmentId: input.departmentId,
              ...(input.leadId !== undefined && { leadId: input.leadId }),
            },
            include: { department: true },
          });
          await writeAudit(tx, actor.id, {
            action: "team.update",
            entity: "Team",
            entityId: team.id,
            changes: {
              name: { from: existing.name, to: team.name },
              departmentId: { from: existing.departmentId, to: team.departmentId },
              ...(input.leadId !== undefined && { leadId: { from: existing.leadId, to: team.leadId } }),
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
      if (input.leadId) {
        const lead = await ctx.prisma.employee.findFirst({ where: { id: input.leadId, status: { not: "EXITED" }, departmentId: input.departmentId } });
        if (!lead) throw new GraphQLError("Team lead must be an active employee in this department", { extensions: { code: "BAD_USER_INPUT" } });
      }

      try {
        return await ctx.prisma.$transaction(async (tx) => {
          const team = await tx.team.create({
            data: {
              name: input.name,
              departmentId: input.departmentId,
              ...(input.leadId !== undefined && { leadId: input.leadId }),
            },
            include: { department: true },
          });
          await writeAudit(tx, actor.id, {
            action: "team.create",
            entity: "Team",
            entityId: team.id,
            changes: {
              name: team.name,
              departmentId: team.departmentId,
              ...(input.leadId !== undefined && { leadId: team.leadId }),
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
  },
};