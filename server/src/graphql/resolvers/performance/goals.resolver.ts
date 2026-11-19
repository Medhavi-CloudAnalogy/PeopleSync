import { z } from "zod";
import type { Prisma, Role } from "@prisma/client";
import type { GraphQLContext } from "../../context";
import { requireAuth } from "../../../utils/guards";
import { writeAudit } from "../../../utils/audit";
import { parseInput } from "../../../utils/validation";
import {
  assertEmployeeAccess,
  allowedEmployeeIds,
  employeeSelect,
  fail,
  HR_ROLES,
  isHr,
  isoDate,
  parseDate,
} from "./access";

const id = z.string().min(1).max(50);
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const successMetricInput = z.object({
  progressType: z.enum(["PERCENTAGE", "NUMBER", "CURRENCY"]),
  startValue: z.number().finite(),
  endValue: z.number().finite(),
  direction: z.enum(["INCREASE_FROM", "DECREASE_FROM"]),
  metricName: z.string().trim().max(120).nullish(),
  autoUpdate: z.boolean(),
  dataSource: z.enum(["JIRA", "SALESFORCE", "GITHUB"]).nullish(),
}).refine((value) => value.startValue !== value.endValue, { message: "Success metric start and end values must differ" })
  .refine((value) => !value.autoUpdate || !!value.dataSource, { message: "Auto-updated metrics require a data source", path: ["dataSource"] })
  .refine((value) => value.progressType !== "PERCENTAGE" || (
    value.startValue >= 0 && value.startValue <= 100 && value.endValue >= 0 && value.endValue <= 100
  ), { message: "Percentage metric values must be between 0 and 100" })
  .refine((value) => value.direction !== "INCREASE_FROM" || value.endValue > value.startValue, {
    message: "Increase metrics must end above their start value",
  })
  .refine((value) => value.direction !== "DECREASE_FROM" || value.endValue < value.startValue, {
    message: "Decrease metrics must end below their start value",
  });
const keyResultsInput = z.array(z.string().trim().min(1).max(200)).max(20);
const goalInput = z.object({
  employeeId: id.nullish(),
  scope: z.enum(["INDIVIDUAL", "ORGANIZATION"]).nullish(),
  title: z.string().trim().min(2).max(160),
  description: z.string().trim().max(2000).nullish(),
  target: z.string().trim().min(1).max(500),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]),
  startsAt: date,
  dueAt: date,
  successMetric: successMetricInput.nullish(),
  keyResults: keyResultsInput.nullish(),
});
const goalUpdateInput = z.object({
  title: z.string().trim().min(2).max(160).optional(),
  description: z.string().trim().max(2000).nullish(),
  target: z.string().trim().min(1).max(500).optional(),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]).optional(),
  startsAt: date.optional(),
  dueAt: date.optional(),
  status: z.enum(["NOT_STARTED", "IN_PROGRESS", "COMPLETED", "CANCELLED"]).optional(),
  successMetric: successMetricInput.nullish(),
  keyResults: keyResultsInput.nullish(),
}).refine((value) => Object.keys(value).length > 0);
const goalKeyResultUpdateInput = z.object({
  name: z.string().trim().min(1).max(200).optional(),
  completed: z.boolean().optional(),
}).refine((value) => Object.keys(value).length > 0);

const goalInclude = {
  employee: { select: employeeSelect },
  successMetric: true,
  keyResults: { orderBy: { position: "asc" as const } },
  history: { include: { actor: { select: employeeSelect } }, orderBy: { createdAt: "asc" as const } },
} satisfies Prisma.PerformanceGoalInclude;

async function assertGoalKeyResultAccess(ctx: GraphQLContext, goalId: string, keyResultId: string) {
  const actor = requireAuth(ctx);
  const allowed = await allowedEmployeeIds(ctx);
  const goal = await ctx.prisma.performanceGoal.findFirst({
    where: { id: goalId, OR: [{ employeeId: { in: allowed } }, { scope: "ORGANIZATION" }] },
    select: { id: true, scope: true },
  });
  if (!goal) throw fail("Goal not found", "NOT_FOUND");
  if (goal.scope === "ORGANIZATION" && !isHr(actor.role)) throw fail("Only HR can manage organization-wide goals", "FORBIDDEN");
  const keyResult = await ctx.prisma.goalKeyResult.findFirst({
    where: { id: keyResultId, goalId: goal.id },
    select: { id: true },
  });
  if (!keyResult) throw fail("Sub-objective not found", "NOT_FOUND");
  return actor;
}

export const performanceGoalResolvers = {
  GoalHistory: {
    createdAt: (entry: { createdAt: Date | string }) =>
      entry.createdAt instanceof Date ? entry.createdAt.toISOString() : new Date(entry.createdAt).toISOString(),
  },
  PerformanceGoal: {
    startsAt: (goal: { startsAt: Date | string }) =>
      isoDate(goal.startsAt instanceof Date ? goal.startsAt : new Date(goal.startsAt)),
    dueAt: (goal: { dueAt: Date | string }) =>
      isoDate(goal.dueAt instanceof Date ? goal.dueAt : new Date(goal.dueAt)),
    createdAt: (goal: { createdAt: Date | string }) =>
      goal.createdAt instanceof Date ? goal.createdAt.toISOString() : new Date(goal.createdAt).toISOString(),
    updatedAt: (goal: { updatedAt: Date | string }) =>
      goal.updatedAt instanceof Date ? goal.updatedAt.toISOString() : new Date(goal.updatedAt).toISOString(),
  },
  Query: {
    myGoals: async (_: unknown, __: unknown, ctx: GraphQLContext) => {
      requireAuth(ctx);
      const employeeId = await ctx.getViewerEmployeeId();
      if (!employeeId) throw fail("No employee profile is linked to this account", "FORBIDDEN");
      return ctx.prisma.performanceGoal.findMany({
        where: { OR: [{ employeeId }, { scope: "ORGANIZATION" }] },
        include: goalInclude,
        orderBy: [{ dueAt: "asc" }, { createdAt: "desc" }],
      });
    },
    goals: async (_: unknown, args: { employeeId?: string | null }, ctx: GraphQLContext) => {
      requireAuth(ctx);
      const allowed = await allowedEmployeeIds(ctx);
      if (args.employeeId && !allowed.includes(args.employeeId)) throw fail("Forbidden", "FORBIDDEN");
      return ctx.prisma.performanceGoal.findMany({
        where: {
          OR: [
            { employeeId: args.employeeId ? { equals: args.employeeId } : { in: allowed } },
            { scope: "ORGANIZATION" },
          ],
        },
        include: goalInclude,
        orderBy: [{ dueAt: "asc" }, { createdAt: "desc" }],
      });
    },
    goal: async (_: unknown, args: { id: string }, ctx: GraphQLContext) => {
      requireAuth(ctx);
      const allowed = await allowedEmployeeIds(ctx);
      const row = await ctx.prisma.performanceGoal.findFirst({
        where: { id: args.id, OR: [{ employeeId: { in: allowed } }, { scope: "ORGANIZATION" }] },
        include: goalInclude,
      });
      if (!row) throw fail("Goal not found", "NOT_FOUND");
      return row;
    },
  },
  Mutation: {
    createGoal: async (_: unknown, args: { input: z.infer<typeof goalInput> }, ctx: GraphQLContext) => {
      const actor = requireAuth(ctx);
      const input = parseInput(goalInput, args.input);
      const scope = input.scope ?? "INDIVIDUAL";
      const employeeId = scope === "ORGANIZATION" ? null : input.employeeId ?? await ctx.getViewerEmployeeId();
      if (scope === "ORGANIZATION") {
        if (!isHr(actor.role)) throw fail("Only HR can create organization-wide goals", "FORBIDDEN");
        if (input.employeeId) throw fail("Organization-wide goals cannot have an individual owner");
      } else {
        if (!employeeId) throw fail("No employee profile is linked to this account", "FORBIDDEN");
        await assertEmployeeAccess(ctx, employeeId);
      }
      const startsAt = parseDate(input.startsAt);
      const dueAt = parseDate(input.dueAt);
      const actorEmployeeId = await ctx.getViewerEmployeeId();
      if (dueAt < new Date(new Date().toISOString().slice(0, 10))) throw fail("A new goal's due date cannot be in the past");
      if (dueAt < startsAt) throw fail("Goal due date must be on or after its start date");
      return ctx.prisma.$transaction(async (tx) => {
        const goal = await tx.performanceGoal.create({
          data: {
            employeeId, scope, title: input.title, description: input.description ?? null,
            target: input.target, priority: input.priority, startsAt, dueAt,
            ...(input.successMetric ? { successMetric: { create: metricData(input.successMetric) } } : {}),
            ...(input.keyResults ? { keyResults: { create: input.keyResults.map((name, position) => ({ name, position })) } } : {}),
            history: { create: { actorId: actorEmployeeId, progress: 0, status: "NOT_STARTED", comment: "Goal created" } },
          },
          include: goalInclude,
        });
        await writeAudit(tx, actor.id, { action: "performance.goal.create", entity: "PerformanceGoal", entityId: goal.id, changes: { employeeId, scope } });
        return goal;
      });
    },
    updateGoal: async (_: unknown, args: { id: string; input: z.infer<typeof goalUpdateInput> }, ctx: GraphQLContext) => {
      const actor = requireAuth(ctx);
      const input = parseInput(goalUpdateInput, args.input);
      const allowed = await allowedEmployeeIds(ctx);
      return ctx.prisma.$transaction(async (tx) => {
        const existing = await tx.performanceGoal.findFirst({
          where: { id: args.id, OR: [{ employeeId: { in: allowed } }, { scope: "ORGANIZATION" }] },
        });
        if (!existing) throw fail("Goal not found", "NOT_FOUND");
        if (existing.scope === "ORGANIZATION" && !isHr(actor.role)) throw fail("Only HR can edit organization-wide goals", "FORBIDDEN");
        if (existing.status === "COMPLETED" || existing.status === "CANCELLED") throw fail("A completed or cancelled goal cannot be changed", "CONFLICT");
        const startsAt = input.startsAt ? parseDate(input.startsAt) : existing.startsAt;
        const dueAt = input.dueAt ? parseDate(input.dueAt) : existing.dueAt;
        if (dueAt < startsAt) throw fail("Goal due date must be on or after its start date");
        const status = input.status ?? existing.status;
        const closing = status === "COMPLETED";
        const progress = closing ? 100 : existing.progress;
        if (!closing && dueAt < new Date(new Date().toISOString().slice(0, 10))) throw fail("A goal's due date cannot be in the past");
        if (status === "COMPLETED" && progress !== 100) throw fail("Set progress to 100 before completing a goal");
        if (status === "NOT_STARTED" && existing.progress !== 0) throw fail("A goal with progress cannot return to NOT_STARTED");
        if (status === "IN_PROGRESS" && existing.progress === 100) throw fail("Set progress below 100 to keep a goal IN_PROGRESS");
        const goal = await tx.performanceGoal.update({
          where: { id: existing.id },
          data: {
            ...(input.title !== undefined ? { title: input.title } : {}),
            ...(input.description !== undefined ? { description: input.description } : {}),
            ...(input.target !== undefined ? { target: input.target } : {}),
            ...(input.priority !== undefined ? { priority: input.priority } : {}),
            startsAt, dueAt, status, progress,
          },
          include: goalInclude,
        });
        if (input.successMetric !== undefined) {
          if (input.successMetric == null) {
            await tx.successMetric.deleteMany({ where: { goalId: goal.id } });
          } else {
            await tx.successMetric.upsert({
              where: { goalId: goal.id },
              create: { goalId: goal.id, ...metricData(input.successMetric) },
              update: metricData(input.successMetric),
            });
          }
        }
        if (input.keyResults !== undefined) {
          const existingKeyResults = await tx.goalKeyResult.findMany({
            where: { goalId: goal.id },
            orderBy: { position: "asc" },
            select: { name: true, completed: true },
          });
          const completionByName = new Map<string, boolean[]>();
          for (const result of existingKeyResults) {
            const values = completionByName.get(result.name) ?? [];
            values.push(result.completed);
            completionByName.set(result.name, values);
          }
          await tx.goalKeyResult.deleteMany({ where: { goalId: goal.id } });
          if (input.keyResults?.length) {
            await tx.goalKeyResult.createMany({
              data: input.keyResults.map((name, position) => {
                const completionValues = completionByName.get(name);
                const completed = completionValues?.shift() ?? false;
                return { goalId: goal.id, name, position, completed };
              }),
            });
          }
        }
        if (status !== existing.status) await tx.goalHistory.create({ data: { goalId: goal.id, actorId: await ctx.getViewerEmployeeId(), progress, status, comment: closing ? "Objective closed" : "Goal status updated" } });
        await writeAudit(tx, actor.id, { action: "performance.goal.update", entity: "PerformanceGoal", entityId: goal.id, changes: { ...input } as Prisma.InputJsonValue });
        return tx.performanceGoal.findUnique({ where: { id: goal.id }, include: goalInclude });
      });
    },
    deleteGoal: async (_: unknown, args: { id: string }, ctx: GraphQLContext) => {
      const actor = requireAuth(ctx);
      const viewerId = await ctx.getViewerEmployeeId();
      const canManageAll = HR_ROLES.includes(actor.role as Role);
      if (!canManageAll && !viewerId) throw fail("No employee profile is linked to this account", "FORBIDDEN");
      return ctx.prisma.$transaction(async (tx) => {
        const goal = await tx.performanceGoal.findFirst({
          where: {
            id: args.id,
            ...(canManageAll ? {} : { employeeId: viewerId }),
          },
        });
        if (!goal) throw fail("Goal not found", "NOT_FOUND");
        if (goal.scope === "ORGANIZATION" && !canManageAll) throw fail("Only HR can delete organization-wide goals", "FORBIDDEN");
        if (goal.status === "COMPLETED" && !canManageAll) throw fail("Completed goals cannot be deleted by their owner", "CONFLICT");
        await writeAudit(tx, actor.id, {
          action: "performance.goal.delete",
          entity: "PerformanceGoal",
          entityId: goal.id,
          changes: { employeeId: goal.employeeId, scope: goal.scope, status: goal.status },
        });
        await tx.performanceGoal.delete({ where: { id: goal.id } });
        return true;
      });
    },
    updateGoalKeyResult: async (
      _: unknown,
      args: { goalId: string; keyResultId: string; input: z.infer<typeof goalKeyResultUpdateInput> },
      ctx: GraphQLContext,
    ) => {
      const actor = await assertGoalKeyResultAccess(ctx, args.goalId, args.keyResultId);
      const input = parseInput(goalKeyResultUpdateInput, args.input);
      return ctx.prisma.$transaction(async (tx) => {
        const keyResult = await tx.goalKeyResult.update({
          where: { id: args.keyResultId },
          data: input,
        });
        await writeAudit(tx, actor.id, {
          action: "performance.goal.key-result.update",
          entity: "GoalKeyResult",
          entityId: keyResult.id,
          changes: input as Prisma.InputJsonValue,
        });
        return keyResult;
      });
    },
    deleteGoalKeyResult: async (
      _: unknown,
      args: { goalId: string; keyResultId: string },
      ctx: GraphQLContext,
    ) => {
      const actor = await assertGoalKeyResultAccess(ctx, args.goalId, args.keyResultId);
      return ctx.prisma.$transaction(async (tx) => {
        await tx.goalKeyResult.delete({ where: { id: args.keyResultId } });
        await writeAudit(tx, actor.id, {
          action: "performance.goal.key-result.delete",
          entity: "GoalKeyResult",
          entityId: args.keyResultId,
          changes: { goalId: args.goalId },
        });
        return true;
      });
    },
    updateGoalProgress: async (_: unknown, args: { id: string; progress: number; comment?: string | null }, ctx: GraphQLContext) => {
      const actor = requireAuth(ctx);
      const input = parseInput(z.object({ id, progress: z.number().int().min(0).max(100), comment: z.string().trim().max(1000).nullish() }), args);
      const allowed = await allowedEmployeeIds(ctx);
      return ctx.prisma.$transaction(async (tx) => {
        const existing = await tx.performanceGoal.findFirst({
          where: { id: input.id, OR: [{ employeeId: { in: allowed } }, { scope: "ORGANIZATION" }] },
        });
        if (!existing) throw fail("Goal not found", "NOT_FOUND");
        if (existing.scope === "ORGANIZATION" && !isHr(actor.role)) throw fail("Only HR can update organization-wide goals", "FORBIDDEN");
        if (existing.status === "COMPLETED" || existing.status === "CANCELLED") throw fail("A completed or cancelled goal cannot be updated", "CONFLICT");
        if (new Date(new Date().toISOString().slice(0, 10)) > existing.dueAt) throw fail("Goal progress cannot be updated after its due date", "CONFLICT");
        const status = input.progress === 100 ? "COMPLETED" : input.progress > 0 ? "IN_PROGRESS" : "NOT_STARTED";
        const goal = await tx.performanceGoal.update({ where: { id: existing.id }, data: { progress: input.progress, status }, include: goalInclude });
        await tx.goalHistory.create({ data: { goalId: existing.id, actorId: await ctx.getViewerEmployeeId(), progress: input.progress, status, comment: input.comment ?? null } });
        await writeAudit(tx, actor.id, { action: "performance.goal.progress", entity: "PerformanceGoal", entityId: goal.id, changes: { progress: input.progress, status } });
        return goal;
      });
    },
  },
};

function metricData(input: z.infer<typeof successMetricInput>) {
  return {
    progressType: input.progressType,
    startValue: input.startValue,
    endValue: input.endValue,
    direction: input.direction,
    metricName: input.metricName ?? null,
    autoUpdate: input.autoUpdate,
    dataSource: input.autoUpdate ? input.dataSource ?? null : null,
  };
}

