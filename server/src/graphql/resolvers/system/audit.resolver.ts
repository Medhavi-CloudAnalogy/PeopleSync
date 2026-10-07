import type { Prisma } from "@prisma/client";
import type { GraphQLContext } from "../../context";
import { requireRole } from "../../../utils/guards";
import { parseInput, pageInput } from "../../../utils/validation";
import { z } from "zod";

const auditLogsInput = pageInput.extend({
  entity: z.string().trim().max(50).nullish().transform((v) => v || undefined),
});

export const auditResolvers = {
  Query: {
    auditLogs: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      requireRole(ctx, "SUPER_ADMIN", "ADMIN");
      const { page, pageSize, search, entity } = parseInput(auditLogsInput, args);

      const where: Prisma.AuditLogWhereInput = {
        ...(entity && { entity }),
        ...(search && { action: { contains: search, mode: "insensitive" } }),
      };

      const [rows, total] = await ctx.prisma.$transaction([
        ctx.prisma.auditLog.findMany({
          where,
          orderBy: { createdAt: "desc" },
          skip: (page - 1) * pageSize,
          take: pageSize,
          include: { actor: { select: { email: true } } },
        }),
        ctx.prisma.auditLog.count({ where }),
      ]);

      return {
        items: rows.map((r) => ({
          id: r.id,
          action: r.action,
          entity: r.entity,
          entityId: r.entityId,
          changes: r.changes ? JSON.stringify(r.changes) : null,
          actorEmail: r.actor?.email ?? null,
          createdAt: r.createdAt.toISOString(),
        })),
        total,
        page,
        pageSize,
      };
    },
  },
};