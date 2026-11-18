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
  headId: z.string().min(1).max(50).nullish(),
});

const updateDepartmentInput = z.object({
  id: z.string().min(1).max(50),
  name: z.string().trim().min(2).max(100),
  parentId: z.string().min(1).max(50).nullish(),
  headId: z.string().min(1).max(50).nullish(),
});

const departmentsInput = pageInput.extend({
  isActive: z.boolean().nullish(),
  sort: z.enum(["name_asc", "name_desc", "created_desc"]).nullish(),
});

async function validParent(prisma: GraphQLContext["prisma"], departmentId: string, parentId: string) {
  if (departmentId === parentId) return false;
  const seen = new Set<string>();
  let current: string | null = parentId;
  while (current && !seen.has(current)) {
    if (current === departmentId) return false;
    seen.add(current);
    const parent: { id: string; parentId: string | null; isActive: boolean } | null =
      await prisma.department.findUnique({ where: { id: current }, select: { id: true, parentId: true, isActive: true } });
    if (!parent) return false;
    if (!parent.isActive) return false;
    current = parent.parentId;
  }
  return true;
}

export const departmentResolvers = {
  Query: {
    departments: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      requireAuth(ctx);
      const { page, pageSize, search, isActive, sort } = parseInput(departmentsInput, args);

      const where: Prisma.DepartmentWhereInput = {
        isActive: isActive ?? true,
        ...(search && { name: { contains: search, mode: "insensitive" } }),
      };

      const [items, total] = await ctx.prisma.$transaction([
        ctx.prisma.department.findMany({
          where,
          orderBy: sort === "created_desc" ? { createdAt: "desc" } : { name: sort === "name_desc" ? "desc" : "asc" },
          skip: (page - 1) * pageSize,
          take: pageSize,
        }),
        ctx.prisma.department.count({ where }),
      ]);

      return { items, total, page, pageSize };
    },
  },
  Mutation: {
    updateDepartment: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      const actor = requireRole(ctx, "SUPER_ADMIN", "ADMIN", "HR");
      const input = parseInput(updateDepartmentInput, args);

      const existing = await ctx.prisma.department.findFirst({ where: { id: input.id, isActive: true } });
      if (!existing) {
        throw new GraphQLError("Department not found", { extensions: { code: "BAD_USER_INPUT" } });
      }
      if (input.parentId && !(await validParent(ctx.prisma, input.id, input.parentId))) {
        throw new GraphQLError("Parent department is invalid or creates a hierarchy cycle", { extensions: { code: "BAD_USER_INPUT" } });
      }
      if (input.headId) {
        const head = await ctx.prisma.employee.findFirst({ where: { id: input.headId, status: { not: "EXITED" } } });
        if (!head) throw new GraphQLError("Department head not found", { extensions: { code: "BAD_USER_INPUT" } });
      }

      try {
        return await ctx.prisma.$transaction(async (tx) => {
          const department = await tx.department.update({
            where: { id: input.id },
            data: {
              name: input.name,
              ...(input.parentId !== undefined && { parentId: input.parentId }),
              ...(input.headId !== undefined && { headId: input.headId }),
            },
          });
          await writeAudit(tx, actor.id, {
            action: "department.update",
            entity: "Department",
            entityId: department.id,
            changes: {
              name: { from: existing.name, to: department.name },
              parentId: input.parentId !== undefined ? { from: existing.parentId, to: department.parentId } : undefined,
              headId: input.headId !== undefined ? { from: existing.headId, to: department.headId } : undefined,
            },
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
    createDepartment: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      const actor = requireRole(ctx, "SUPER_ADMIN", "ADMIN", "HR");
      const input = parseInput(createDepartmentInput, args);

      if (input.parentId) {
        const parent = await ctx.prisma.department.findUnique({ where: { id: input.parentId } });
        if (!parent || !parent.isActive) {
          throw new GraphQLError("Parent department not found", {
            extensions: { code: "BAD_USER_INPUT" },
          });
        }
        if (input.headId) {
          const head = await ctx.prisma.employee.findFirst({ where: { id: input.headId, status: { not: "EXITED" } } });
          if (!head) throw new GraphQLError("Department head not found", { extensions: { code: "BAD_USER_INPUT" } });
        }
      }

      try {
        return await ctx.prisma.$transaction(async (tx) => {
          const department = await tx.department.create({
            data: {
              name: input.name,
              parentId: input.parentId ?? null,
              ...(input.headId !== undefined && { headId: input.headId }),
            },
          });
          await writeAudit(tx, actor.id, {
            action: "department.create",
            entity: "Department",
            entityId: department.id,
            changes: {
              name: department.name,
              parentId: department.parentId,
              ...(input.headId !== undefined && { headId: department.headId }),
            },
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