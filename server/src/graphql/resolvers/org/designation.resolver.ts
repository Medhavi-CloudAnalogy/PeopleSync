import { z } from "zod";
import { GraphQLError } from "graphql";
import type { Prisma } from "@prisma/client";
import type { GraphQLContext } from "../../context";
import { requireAuth, requireRole } from "../../../utils/guards";
import { parseInput, pageInput } from "../../../utils/validation";
import { writeAudit } from "../../../utils/audit";

const createDesignationInput = z.object({
  title: z.string().trim().min(2).max(100),
  level: z.number().int().min(1).max(50).nullish(),
  grade: z.string().trim().max(50).nullish(),
});

const updateDesignationInput = createDesignationInput.extend({ id: z.string().min(1).max(50) });

export const designationResolvers = {
  Query: {
    designations: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      requireAuth(ctx);
      const { page, pageSize, search, isActive, sort } = parseInput(pageInput.extend({
        isActive: z.boolean().nullish(),
        sort: z.enum(["name_asc", "name_desc", "created_desc"]).nullish(),
      }), args);

      const where: Prisma.DesignationWhereInput = {
        isActive: isActive ?? true,
        ...(search && { title: { contains: search, mode: "insensitive" } }),
      };

      const [items, total] = await ctx.prisma.$transaction([
        ctx.prisma.designation.findMany({
          where,
          orderBy: sort === "created_desc" ? [{ createdAt: "desc" }] : [{ level: { sort: "asc", nulls: "last" } }, { title: sort === "name_desc" ? "desc" : "asc" }],
          skip: (page - 1) * pageSize,
          take: pageSize,
        }),
        ctx.prisma.designation.count({ where }),
      ]);

      return { items, total, page, pageSize };
    },
  },
  Mutation: {
    updateDesignation: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      const actor = requireRole(ctx, "SUPER_ADMIN", "ADMIN", "HR");
      const input = parseInput(updateDesignationInput, args);

      const existing = await ctx.prisma.designation.findFirst({ where: { id: input.id, isActive: true } });
      if (!existing) {
        throw new GraphQLError("Designation not found", { extensions: { code: "BAD_USER_INPUT" } });
      }

      try {
        return await ctx.prisma.$transaction(async (tx) => {
          const designation = await tx.designation.update({
            where: { id: input.id },
            data: {
              title: input.title,
              level: input.level ?? null,
              ...(input.grade !== undefined && { grade: input.grade || null }),
            },
          });
          await writeAudit(tx, actor.id, {
            action: "designation.update",
            entity: "Designation",
            entityId: designation.id,
            changes: {
              title: { from: existing.title, to: designation.title },
              level: { from: existing.level, to: designation.level },
              ...(input.grade !== undefined && { grade: { from: existing.grade, to: designation.grade } }),
            },
          });
          return designation;
        });
      } catch (e) {
        if ((e as { code?: string }).code === "P2002") {
          throw new GraphQLError("A designation with that title already exists", {
            extensions: { code: "BAD_USER_INPUT" },
          });
        }
        throw e;
      }
    },
    createDesignation: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      const actor = requireRole(ctx, "SUPER_ADMIN", "ADMIN", "HR");
      const input = parseInput(createDesignationInput, args);

      try {
        return await ctx.prisma.$transaction(async (tx) => {
          const designation = await tx.designation.create({
            data: {
              title: input.title,
              level: input.level ?? null,
              ...(input.grade !== undefined && { grade: input.grade || null }),
            },
          });
          await writeAudit(tx, actor.id, {
            action: "designation.create",
            entity: "Designation",
            entityId: designation.id,
            changes: {
              title: designation.title,
              level: designation.level,
              ...(input.grade !== undefined && { grade: designation.grade }),
            },
          });
          return designation;
        });
      } catch (e) {
        if ((e as { code?: string }).code === "P2002") {
          throw new GraphQLError("A designation with that title already exists", {
            extensions: { code: "BAD_USER_INPUT" },
          });
        }
        throw e;
      }
    },
  },
};