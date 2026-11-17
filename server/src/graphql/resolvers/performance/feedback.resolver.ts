import { z } from "zod";
import type { Prisma, Role } from "@prisma/client";
import type { GraphQLContext } from "../../context";
import { requireAuth } from "../../../utils/guards";
import { writeAudit } from "../../../utils/audit";
import { parseInput } from "../../../utils/validation";
import {
  allowedEmployeeIds,
  employeeSelect,
  fail,
  isHr,
} from "./access";

const id = z.string().min(1).max(50);
const feedbackInput = z.object({
  recipientId: id,
  category: z.enum(["STRENGTH", "IMPROVEMENT", "COLLABORATION", "RECOGNITION"]),
  visibility: z.enum(["PRIVATE", "SHARED"]).nullish(),
  message: z.string().trim().min(3).max(5000),
});
const feedbackInclude = {
  sender: { select: employeeSelect },
  recipient: { select: employeeSelect },
} satisfies Prisma.PerformanceFeedbackInclude;

function feedbackWhereForViewer(viewerId: string, allowed: string[], role: Role): Prisma.PerformanceFeedbackWhereInput {
  if (isHr(role)) return {};
  return {
    OR: [
      { senderId: viewerId },
      { recipientId: viewerId },
      ...(role === "MANAGER" ? [{ recipientId: { in: allowed.filter((id) => id !== viewerId) } }] : []),
    ],
  };
}

export const performanceFeedbackResolvers = {
  Query: {
    feedback: async (_: unknown, args: { id: string }, ctx: GraphQLContext) => {
      const user = requireAuth(ctx);
      const viewerId = isHr(user.role as Role) ? null : await ctx.getViewerEmployeeId();
      if (!isHr(user.role as Role) && !viewerId) throw fail("No employee profile is linked to this account", "FORBIDDEN");
      const allowed = isHr(user.role as Role) ? [] : await allowedEmployeeIds(ctx);
      const row = await ctx.prisma.performanceFeedback.findFirst({
        where: { id: args.id, ...feedbackWhereForViewer(viewerId ?? "", allowed, user.role as Role) },
        include: feedbackInclude,
      });
      if (!row) throw fail("Feedback not found", "NOT_FOUND");
      return row;
    },
    feedbackHistory: async (_: unknown, args: { employeeId?: string | null }, ctx: GraphQLContext) => {
      const user = requireAuth(ctx);
      const viewerId = await ctx.getViewerEmployeeId();
      const employeeId = args.employeeId ?? viewerId;
      if (!employeeId) throw fail("An employee profile is required to view feedback history", "FORBIDDEN");
      const allowed = await allowedEmployeeIds(ctx);
      if (!allowed.includes(employeeId)) throw fail("Forbidden", "FORBIDDEN");
      const where: Prisma.PerformanceFeedbackWhereInput = isHr(user.role as Role)
        ? { OR: [{ senderId: employeeId }, { recipientId: employeeId }] }
        : employeeId === viewerId
          ? { OR: [{ senderId: viewerId! }, { recipientId: viewerId! }] }
          : { recipientId: employeeId };
      const rows = await ctx.prisma.performanceFeedback.findMany({ where, include: feedbackInclude, orderBy: { createdAt: "desc" } });
      return rows.map((row) => ({ ...row, createdAt: row.createdAt.toISOString() }));
    },
  },
  Mutation: {
    createFeedback: async (_: unknown, args: { input: z.infer<typeof feedbackInput> }, ctx: GraphQLContext) => {
      const user = requireAuth(ctx);
      const senderId = await ctx.getViewerEmployeeId();
      if (!senderId) throw fail("No employee profile is linked to this account", "FORBIDDEN");
      const input = parseInput(feedbackInput, args.input);
      if (input.recipientId === senderId) throw fail("You cannot send peer feedback to yourself");
      const recipient = await ctx.prisma.employee.findFirst({ where: { id: input.recipientId, status: "ACTIVE", user: { isActive: true } }, select: { id: true } });
      if (!recipient) throw fail("Feedback recipient not found or inactive", "NOT_FOUND");
      return ctx.prisma.$transaction(async (tx) => {
        const row = await tx.performanceFeedback.create({
          data: {
            senderId, recipientId: input.recipientId,
            category: input.category, visibility: input.visibility ?? "SHARED", message: input.message,
          },
          include: feedbackInclude,
        });
        await writeAudit(tx, user.id, { action: "performance.feedback.create", entity: "PerformanceFeedback", entityId: row.id, changes: { senderId, recipientId: row.recipientId, category: row.category } });
        return row;
      });
    },
  },
};
