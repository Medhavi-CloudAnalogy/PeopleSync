import { GraphQLError } from "graphql";
import { z } from "zod";
import type { Notification, Prisma } from "@prisma/client";
import type { GraphQLContext } from "../../context";
import { requireAuth } from "../../../utils/guards";
import { pageInput, parseInput } from "../../../utils/validation";

const notificationArgs = pageInput.extend({ unreadOnly: z.boolean().nullish() });
const idArgs = z.object({ id: z.string().min(1).max(50) });

type NotificationRow = Notification;

function toDTO(row: NotificationRow) {
  return {
    ...row,
    createdAt: row.createdAt.toISOString(),
    readAt: row.readAt?.toISOString() ?? null,
  };
}

function requireEmployeeId(employeeId: string | null): string {
  if (!employeeId) {
    throw new GraphQLError("No employee profile is linked to this account", {
      extensions: { code: "FORBIDDEN" },
    });
  }
  return employeeId;
}

export const notificationResolvers = {
  Query: {
    notifications: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      requireAuth(ctx);
      const { page, pageSize, unreadOnly } = parseInput(notificationArgs, args);
      const recipientId = await ctx.getViewerEmployeeId();
      if (!recipientId) return { items: [], total: 0, page, pageSize };

      const where: Prisma.NotificationWhereInput = {
        recipientId,
        ...(unreadOnly && { readAt: null }),
      };
      const [rows, total] = await ctx.prisma.$transaction([
        ctx.prisma.notification.findMany({
          where,
          orderBy: { createdAt: "desc" },
          skip: (page - 1) * pageSize,
          take: pageSize,
        }),
        ctx.prisma.notification.count({ where }),
      ]);
      return { items: rows.map(toDTO), total, page, pageSize };
    },

    unreadNotificationCount: async (_: unknown, __: unknown, ctx: GraphQLContext) => {
      requireAuth(ctx);
      const recipientId = await ctx.getViewerEmployeeId();
      if (!recipientId) return 0;
      return ctx.prisma.notification.count({ where: { recipientId, readAt: null } });
    },
  },

  Mutation: {
    markNotificationRead: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      requireAuth(ctx);
      const { id } = parseInput(idArgs, args);
      const recipientId = requireEmployeeId(await ctx.getViewerEmployeeId());
      await ctx.prisma.notification.updateMany({
        where: { id, recipientId, readAt: null },
        data: { readAt: new Date() },
      });
      const row = await ctx.prisma.notification.findFirst({ where: { id, recipientId } });
      if (!row) {
        throw new GraphQLError("Notification not found", { extensions: { code: "NOT_FOUND" } });
      }
      return toDTO(row);
    },

    markAllNotificationsRead: async (_: unknown, __: unknown, ctx: GraphQLContext) => {
      requireAuth(ctx);
      const recipientId = requireEmployeeId(await ctx.getViewerEmployeeId());
      const result = await ctx.prisma.notification.updateMany({
        where: { recipientId, readAt: null },
        data: { readAt: new Date() },
      });
      return result.count;
    },
  },
};
