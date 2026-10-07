import { z } from "zod";
import { GraphQLError } from "graphql";
import type { Prisma } from "@prisma/client";
import type { GraphQLContext } from "../../context";
import { requireAuth, requireRole } from "../../../utils/guards";
import { parseInput, pageInput } from "../../../utils/validation";
import { writeAudit } from "../../../utils/audit";

const createDepartmentInput = z.object({
  name: z.string().trim().min(2).max(100),
  parentId: z.string().min(1).max(50).nullish(),
});

export const departmentResolvers = {
  Query: {
    departments: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      requireAuth(ctx);
      const { page, pageSize, search } = parseInput(pageInput, args);

      const where: Prisma.DepartmentWhereInput = {
        isActive: true,
        ...(search && { name: { contains: search, mode: "insensitive" } }),
      };

      const [items, total] = await ctx.prisma.$transaction([
        ctx.prisma.department.findMany({
          where,
          orderBy: { name: "asc" },
          skip: (page - 1) * pageSize,
          take: pageSize,
        }),
        ctx.prisma.department.count({ where }),
      ]);

      return { items, total, page, pageSize };
    },
  },
  Mutation: {
    createDepartment: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      const actor = requireRole(ctx, "SUPER_ADMIN", "ADMIN", "HR");
      const input = parseInput(createDepartmentInput, args);

      if (input.parentId) {
        const parent = await ctx.prisma.department.findUnique({ where: { id: input.parentId } });
        if (!parent) {
          throw new GraphQLError("Parent department not found", {
            extensions: { code: "BAD_USER_INPUT" },
          });
        }
      }

      try {
        return await ctx.prisma.$transaction(async (tx) => {
          const department = await tx.department.create({
            data: { name: input.name, parentId: input.parentId ?? null },
          });
          await writeAudit(tx, actor.id, {
            action: "department.create",
            entity: "Department",
            entityId: department.id,
            changes: { name: department.name, parentId: department.parentId },
          });
          return department;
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