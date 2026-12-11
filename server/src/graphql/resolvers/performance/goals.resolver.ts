import { z } from "zod";
import { randomUUID } from "node:crypto";
import { Prisma, type Role } from "@prisma/client";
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
import { publishNotificationRefresh, submissionRecipients } from "../../../utils/notifications";

const id = z.string().min(1).max(50);
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const SUBMITTED_FOR_APPROVAL = "Objective submitted for manager approval";
const RESUBMITTED_FOR_APPROVAL = "Objective resubmitted for manager approval";
const APPROVED_COMMENT = "Objective approved";
const REJECTED_COMMENT = "Objective rejected";
const approvalDecisionInput = z.object({
  id,
  decision: z.enum(["APPROVE", "REJECT"]),
  note: z.string().trim().max(500).nullish(),
});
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
  progress: z.number().int().min(0).max(100).optional(),
  comment: z.string().trim().max(1000).nullish(),
  description: z.string().trim().max(2000).nullish(),
  scope: z.enum(["INDIVIDUAL", "ORGANIZATION"]).nullish(),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]).nullish(),
  startsAt: date.nullish(),
  dueAt: date.nullish(),
  successMetric: successMetricInput.nullish(),
}).refine((value) => Object.keys(value).length > 0);
const goalKeyResultCreateInput = z.object({
  name: z.string().trim().min(1).max(200),
  description: z.string().trim().max(2000).nullish(),
  scope: z.enum(["INDIVIDUAL", "ORGANIZATION"]),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]),
  startsAt: date,
  dueAt: date,
  successMetric: successMetricInput,
});

const goalInclude = {
  employee: { select: employeeSelect },
  successMetric: true,
  keyResults: { orderBy: { position: "asc" as const } },
  history: { include: { actor: { select: employeeSelect } }, orderBy: [{ createdAt: "asc" as const }, { id: "asc" as const }] },
} satisfies Prisma.PerformanceGoalInclude;

type GoalHistoryEntry = { comment: string | null; createdAt?: Date | string };
type GoalKeyResultProgress = { progress: number };
type GoalChangeFlagRow = { goalId: string; type: GoalChangeRequestType };
type GoalKeyResultDetailsRow = {
  progress: number;
  deletionRequested: boolean;
  description: string | null;
  scope: "INDIVIDUAL" | "ORGANIZATION";
  priority: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  startsAt: Date;
  dueAt: Date;
  progressType: "PERCENTAGE" | "NUMBER" | "CURRENCY" | null;
  startValue: number | null;
  endValue: number | null;
  direction: "INCREASE_FROM" | "DECREASE_FROM" | null;
  metricName: string | null;
  autoUpdate: boolean | null;
  dataSource: "JIRA" | "SALESFORCE" | "GITHUB" | null;
  employeeId: string | null;
  employeeCode: string | null;
  firstName: string | null;
  lastName: string | null;
  departmentId: string | null;
  managerId: string | null;
};

function approvalStatus(history: GoalHistoryEntry[] = []) {
  let latestSubmission = -1;
  let latestDecision = -1;
  let decision: "APPROVED" | "REJECTED" | null = null;
  for (const [index, { comment }] of history.entries()) {
    if (comment === SUBMITTED_FOR_APPROVAL || comment === RESUBMITTED_FOR_APPROVAL) {
      latestSubmission = index;
    } else if (comment === APPROVED_COMMENT || comment?.startsWith(`${REJECTED_COMMENT}:`)) {
      latestDecision = index;
      decision = comment === APPROVED_COMMENT ? "APPROVED" : "REJECTED";
    }
  }
  if (latestSubmission < 0) return "NOT_REQUIRED" as const;
  if (latestSubmission > latestDecision) return "PENDING" as const;
  return decision ?? "PENDING";
}

function nextHistoryTime(history: GoalHistoryEntry[]) {
  const latestTime = history.reduce((latest, entry) => {
    const time = entry.createdAt instanceof Date
      ? entry.createdAt.getTime()
      : entry.createdAt ? new Date(entry.createdAt).getTime() : 0;
    return Number.isFinite(time) ? Math.max(latest, time) : latest;
  }, 0);
  return new Date(Math.max(Date.now(), latestTime + 1));
}

function progressFromKeyResults(keyResults: GoalKeyResultProgress[]) {
  return keyResults.length
    ? Math.round(keyResults.reduce((total, result) => total + result.progress, 0) / keyResults.length)
    : 0;
}

function loadGoalKeyResultProgress(tx: Prisma.TransactionClient, goalId: string) {
  return tx.$queryRaw<GoalKeyResultProgress[]>(Prisma.sql`
    SELECT GREATEST(
      COALESCE("progress", 0),
      CASE WHEN "completed" THEN 100 ELSE 0 END
    ) AS "progress"
    FROM "GoalKeyResult"
    WHERE "goalId" = ${goalId}
    ORDER BY "position" ASC
  `);
}

type GoalChangeRequestType = "EDIT_GOAL" | "DELETE_GOAL" | "EDIT_KEY_RESULT" | "DELETE_KEY_RESULT";

async function createGoalChangeRequest(
  tx: Prisma.TransactionClient,
  input: {
    goalId: string;
    keyResultId?: string;
    type: GoalChangeRequestType;
    payload?: unknown;
    requestedById: string;
  },
) {
  const pending = await tx.$queryRaw<{ id: string }[]>(Prisma.sql`
    SELECT "id" FROM "GoalChangeRequest"
    WHERE "goalId" = ${input.goalId} AND "status" = 'PENDING'::"GoalChangeStatus"
    LIMIT 1 FOR UPDATE
  `);
  if (pending.length) throw fail("There is already a pending change request for this objective", "CONFLICT");
  const [request] = await tx.$queryRaw<{ id: string }[]>(Prisma.sql`
    INSERT INTO "GoalChangeRequest" ("id", "goalId", "keyResultId", "type", "payload", "requestedById")
    VALUES (
      ${randomUUID()},
      ${input.goalId},
      ${input.keyResultId ?? null},
      CAST(${input.type} AS "GoalChangeType"),
      ${input.payload === undefined ? null : JSON.stringify(input.payload)}::jsonb,
      ${input.requestedById}
    )
    RETURNING "id"
  `);
  return request.id;
}

async function notifyObjective(
  tx: Prisma.TransactionClient,
  recipientIds: string[],
  actorEmployeeId: string | null,
  input: {
    type: string;
    title: string;
    body: string;
    entity: string;
    entityId: string;
    link: string;
  },
) {
  const recipients = [...new Set(recipientIds)].filter((id) => id !== actorEmployeeId);
  if (!recipients.length) return;
  await tx.$executeRaw(Prisma.sql`
    INSERT INTO "Notification" ("id", "recipientId", "type", "title", "body", "entity", "entityId", "link", "createdAt")
    VALUES ${Prisma.join(recipients.map((recipientId) => Prisma.sql`(
      ${randomUUID()},
      ${recipientId},
      CAST(${input.type} AS "NotificationType"),
      ${input.title},
      ${input.body},
      ${input.entity},
      ${input.entityId},
      ${input.link},
      CURRENT_TIMESTAMP
    )`))}
  `);
  await publishNotificationRefresh(tx, recipients);
}

async function addGoalChangeFlags<T extends { id: string }>(
  ctx: GraphQLContext,
  goals: T[],
): Promise<Array<T & { changeRequestPending: boolean; deletionRequested: boolean }>> {
  if (!goals.length) return [];
  const rows = await ctx.prisma.$queryRaw<GoalChangeFlagRow[]>(Prisma.sql`
    SELECT "goalId", "type"
    FROM "GoalChangeRequest"
    WHERE "status" = 'PENDING'::"GoalChangeStatus"
      AND "goalId" IN (${Prisma.join(goals.map(({ id: goalId }) => Prisma.sql`${goalId}`))})
  `);
  const requestsByGoal = new Map<string, Set<GoalChangeRequestType>>();
  for (const row of rows) {
    const types = requestsByGoal.get(row.goalId) ?? new Set<GoalChangeRequestType>();
    types.add(row.type);
    requestsByGoal.set(row.goalId, types);
  }
  return goals.map((goal) => {
    const types = requestsByGoal.get(goal.id);
    return {
      ...goal,
      changeRequestPending: Boolean(types?.size),
      deletionRequested: types?.has("DELETE_GOAL") ?? false,
    } as T & { changeRequestPending: boolean; deletionRequested: boolean };
  });
}

async function applyGoalKeyResultEdit(
  tx: Prisma.TransactionClient,
  keyResultId: string,
  input: z.infer<typeof goalKeyResultUpdateInput>,
) {
  const metric = input.successMetric;
  const progressToSave = input.progress
    ?? (input.completed === true ? 100 : input.completed === false ? 0 : undefined);
  const updated = await tx.goalKeyResult.update({
    where: { id: keyResultId },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.progress !== undefined || input.completed !== undefined
        ? { completed: input.progress !== undefined ? input.progress === 100 : input.completed }
        : {}),
    },
  });
  await tx.$executeRaw`
    UPDATE "GoalKeyResult"
    SET
      "description" = CASE WHEN ${input.description !== undefined} THEN ${input.description ?? null} ELSE "description" END,
      "scope" = CASE WHEN ${input.scope !== undefined} THEN CAST(${input.scope ?? null} AS "GoalScope") ELSE "scope" END,
      "priority" = CASE WHEN ${input.priority !== undefined} THEN CAST(${input.priority ?? null} AS "GoalPriority") ELSE "priority" END,
      "startsAt" = CASE WHEN ${input.startsAt !== undefined} THEN ${input.startsAt ? parseDate(input.startsAt) : null} ELSE "startsAt" END,
      "dueAt" = CASE WHEN ${input.dueAt !== undefined} THEN ${input.dueAt ? parseDate(input.dueAt) : null} ELSE "dueAt" END,
      "progressType" = CASE WHEN ${metric !== undefined} THEN CAST(${metric?.progressType ?? null} AS "GoalProgressType") ELSE "progressType" END,
      "startValue" = CASE WHEN ${metric !== undefined} THEN ${metric?.startValue ?? null} ELSE "startValue" END,
      "endValue" = CASE WHEN ${metric !== undefined} THEN ${metric?.endValue ?? null} ELSE "endValue" END,
      "direction" = CASE WHEN ${metric !== undefined} THEN CAST(${metric?.direction ?? null} AS "GoalProgressDirection") ELSE "direction" END,
      "metricName" = CASE WHEN ${metric !== undefined} THEN ${metric?.metricName ?? null} ELSE "metricName" END,
      "autoUpdate" = CASE WHEN ${metric !== undefined} THEN ${metric?.autoUpdate ?? null} ELSE "autoUpdate" END,
      "dataSource" = CASE WHEN ${metric !== undefined} THEN CAST(${metric?.dataSource ?? null} AS "GoalDataSource") ELSE "dataSource" END,
      "progress" = CASE WHEN ${progressToSave !== undefined} THEN ${progressToSave ?? null} ELSE "progress" END
    WHERE "id" = ${keyResultId}
  `;
  return updated;
}

async function createGoalKeyResult(
  tx: Prisma.TransactionClient,
  goalId: string,
  input: z.infer<typeof goalKeyResultCreateInput>,
) {
  const startsAt = parseDate(input.startsAt);
  const dueAt = parseDate(input.dueAt);
  if (dueAt < startsAt) throw fail("Sub-objective due date must be on or after its start date");
  const position = await tx.goalKeyResult.count({ where: { goalId } });
  return tx.goalKeyResult.create({
    data: {
      goalId,
      name: input.name,
      description: input.description ?? null,
      scope: input.scope,
      priority: input.priority,
      startsAt,
      dueAt,
      ...metricData(input.successMetric),
      position,
    },
  });
}

async function applyGoalEdit(
  tx: Prisma.TransactionClient,
  goal: { id: string; startsAt: Date; dueAt: Date; status: "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED"; progress: number; keyResults: { id: string; name: string; position: number }[] },
  input: z.infer<typeof goalUpdateInput>,
) {
  const startsAt = input.startsAt ? parseDate(input.startsAt) : goal.startsAt;
  const dueAt = input.dueAt ? parseDate(input.dueAt) : goal.dueAt;
  if (dueAt < startsAt) throw fail("Goal due date must be on or after its start date");
  const status = input.status ?? goal.status;
  if (status === "COMPLETED" && goal.progress !== 100) {
    throw fail("Set progress to 100 before completing a goal");
  }
  const updated = await tx.performanceGoal.update({
    where: { id: goal.id },
    data: {
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.target !== undefined ? { target: input.target } : {}),
      ...(input.priority !== undefined ? { priority: input.priority } : {}),
      ...(input.status !== undefined ? { status: input.status } : {}),
      startsAt,
      dueAt,
    },
    include: goalInclude,
  });
  if (input.successMetric !== undefined) {
    if (input.successMetric === null) {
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
    const existingByName = new Map<string, typeof goal.keyResults>();
    for (const result of goal.keyResults) {
      const values = existingByName.get(result.name) ?? [];
      values.push(result);
      existingByName.set(result.name, values);
    }
    const retainedIds = new Set<string>();
    const additions: { goalId: string; name: string; position: number }[] = [];
    for (const [position, name] of (input.keyResults ?? []).entries()) {
      const existing = existingByName.get(name)?.shift();
      if (existing) {
        retainedIds.add(existing.id);
        if (existing.position !== position) {
          await tx.goalKeyResult.update({ where: { id: existing.id }, data: { position } });
        }
      } else {
        additions.push({ goalId: goal.id, name, position });
      }
    }
    const removedIds = goal.keyResults.filter((result) => !retainedIds.has(result.id)).map((result) => result.id);
    if (removedIds.length) await tx.goalKeyResult.deleteMany({ where: { id: { in: removedIds } } });
    for (const result of additions) await tx.goalKeyResult.create({ data: result });
    const keyResults = await loadGoalKeyResultProgress(tx, goal.id);
    const progress = keyResults.length || goal.keyResults.length
      ? progressFromKeyResults(keyResults)
      : updated.progress;
    await tx.performanceGoal.update({
      where: { id: goal.id },
      data: { progress, status: keyResults.length || goal.keyResults.length ? progressStatus(progress) : status },
    });
  }
  return updated;
}

function progressStatus(progress: number): "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED" {
  return progress === 100 ? "COMPLETED" : progress > 0 ? "IN_PROGRESS" : "NOT_STARTED";
}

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
  GoalKeyResult: {
    details: async (result: { id: string }, _: unknown, ctx: GraphQLContext) => {
      const [row] = await ctx.prisma.$queryRaw<GoalKeyResultDetailsRow[]>(Prisma.sql`
        SELECT
          kr."description",
          GREATEST(COALESCE(kr."progress", 0), CASE WHEN kr."completed" THEN 100 ELSE 0 END) AS "progress",
          EXISTS (
            SELECT 1 FROM "GoalChangeRequest" request
            WHERE request."keyResultId" = kr."id"
              AND request."type" = 'DELETE_KEY_RESULT'::"GoalChangeType"
              AND request."status" = 'PENDING'::"GoalChangeStatus"
          ) AS "deletionRequested",
          COALESCE(kr."scope", goal."scope") AS "scope",
          COALESCE(kr."priority", goal."priority") AS "priority",
          COALESCE(kr."startsAt", goal."startsAt") AS "startsAt",
          COALESCE(kr."dueAt", goal."dueAt") AS "dueAt",
          COALESCE(kr."progressType", metric."progressType") AS "progressType",
          COALESCE(kr."startValue", metric."startValue") AS "startValue",
          COALESCE(kr."endValue", metric."endValue") AS "endValue",
          COALESCE(kr."direction", metric."direction") AS "direction",
          COALESCE(kr."metricName", metric."metricName") AS "metricName",
          COALESCE(kr."autoUpdate", metric."autoUpdate", false) AS "autoUpdate",
          COALESCE(kr."dataSource", metric."dataSource") AS "dataSource",
          employee."id" AS "employeeId",
          employee."employeeCode",
          employee."firstName",
          employee."lastName",
          employee."departmentId",
          employee."managerId"
        FROM "GoalKeyResult" kr
        JOIN "PerformanceGoal" goal ON goal."id" = kr."goalId"
        LEFT JOIN "SuccessMetric" metric ON metric."goalId" = goal."id"
        LEFT JOIN "Employee" employee ON employee."id" = goal."employeeId"
        WHERE kr."id" = ${result.id}
      `);
      if (!row) throw fail("Sub-objective not found", "NOT_FOUND");
      return {
        progress: row.progress,
        deletionRequested: row.deletionRequested,
        description: row.description,
        scope: row.scope,
        priority: row.priority,
        startsAt: isoDate(row.startsAt),
        dueAt: isoDate(row.dueAt),
        successMetric: row.progressType && row.startValue !== null && row.endValue !== null && row.direction
          ? {
            progressType: row.progressType,
            startValue: row.startValue,
            endValue: row.endValue,
            direction: row.direction,
            metricName: row.metricName,
            autoUpdate: row.autoUpdate ?? false,
            dataSource: row.dataSource,
          }
          : null,
        employee: row.employeeId
          ? {
            id: row.employeeId,
            employeeCode: row.employeeCode ?? "",
            firstName: row.firstName ?? "",
            lastName: row.lastName ?? "",
            departmentId: row.departmentId ?? "",
            managerId: row.managerId,
          }
          : null,
      };
    },
  },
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
    approvalStatus: (goal: { history?: GoalHistoryEntry[] }) => approvalStatus(goal.history),
    changeRequestPending: async (goal: { id: string; changeRequestPending?: boolean }, _: unknown, ctx: GraphQLContext) =>
      goal.changeRequestPending ?? (await addGoalChangeFlags(ctx, [{ id: goal.id }]))[0].changeRequestPending,
    deletionRequested: async (goal: { id: string; deletionRequested?: boolean }, _: unknown, ctx: GraphQLContext) =>
      goal.deletionRequested ?? (await addGoalChangeFlags(ctx, [{ id: goal.id }]))[0].deletionRequested,
  },
  Query: {
    myGoals: async (_: unknown, __: unknown, ctx: GraphQLContext) => {
      requireAuth(ctx);
      const employeeId = await ctx.getViewerEmployeeId();
      if (!employeeId) throw fail("No employee profile is linked to this account", "FORBIDDEN");
      const goals = await ctx.prisma.performanceGoal.findMany({
        where: { OR: [{ employeeId }, { scope: "ORGANIZATION" }] },
        include: goalInclude,
        orderBy: [{ dueAt: "asc" }, { createdAt: "desc" }],
      });
      return addGoalChangeFlags(ctx, goals);
    },
    goals: async (_: unknown, args: { employeeId?: string | null }, ctx: GraphQLContext) => {
      requireAuth(ctx);
      const allowed = await allowedEmployeeIds(ctx);
      if (args.employeeId && !allowed.includes(args.employeeId)) throw fail("Forbidden", "FORBIDDEN");
      const goals = await ctx.prisma.performanceGoal.findMany({
        where: {
          OR: [
            { employeeId: args.employeeId ? { equals: args.employeeId } : { in: allowed } },
            { scope: "ORGANIZATION" },
          ],
        },
        include: goalInclude,
        orderBy: [{ dueAt: "asc" }, { createdAt: "desc" }],
      });
      return addGoalChangeFlags(ctx, goals);
    },
    pendingGoalApprovals: async (_: unknown, __: unknown, ctx: GraphQLContext) => {
      const actor = requireAuth(ctx);
      if (!isHr(actor.role) && actor.role !== "MANAGER") {
        throw fail("Only managers and HR can review objectives", "FORBIDDEN");
      }
      const employeeId = await ctx.getViewerEmployeeId();
      if (!isHr(actor.role) && !employeeId) throw fail("No employee profile is linked to this account", "FORBIDDEN");
      const rows = await ctx.prisma.performanceGoal.findMany({
        where: {
          ...(isHr(actor.role) ? {} : { employee: { managerId: employeeId } }),
          history: { some: { comment: { in: [SUBMITTED_FOR_APPROVAL, RESUBMITTED_FOR_APPROVAL] } } },
        },
        include: goalInclude,
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      });
      return addGoalChangeFlags(ctx, rows.filter((goal) => approvalStatus(goal.history) === "PENDING"));
    },
    pendingGoalChangeRequests: async (_: unknown, __: unknown, ctx: GraphQLContext) => {
      const actor = requireAuth(ctx);
      if (!isHr(actor.role) && actor.role !== "MANAGER") {
        throw fail("Only managers and HR can review objective changes", "FORBIDDEN");
      }
      const reviewerId = await ctx.getViewerEmployeeId();
      if (!isHr(actor.role) && !reviewerId) throw fail("No employee profile is linked to this account", "FORBIDDEN");
      const requests = await ctx.prisma.$queryRaw<{
        id: string;
        goalId: string;
        keyResultId: string | null;
        type: GoalChangeRequestType;
        payload: unknown;
        requestedById: string;
        createdAt: Date;
      }[]>(Prisma.sql`
        SELECT request."id", request."goalId", request."keyResultId", request."type",
          request."payload", request."requestedById", request."createdAt"
        FROM "GoalChangeRequest" request
        JOIN "PerformanceGoal" goal ON goal."id" = request."goalId"
        LEFT JOIN "Employee" employee ON employee."id" = goal."employeeId"
        WHERE request."status" = 'PENDING'::"GoalChangeStatus"
          AND (${isHr(actor.role)} OR employee."managerId" = ${reviewerId})
        ORDER BY request."createdAt" ASC, request."id" ASC
      `);
      const mapped = await Promise.all(requests.map(async (request) => {
        const [goal, requester] = await Promise.all([
          ctx.prisma.performanceGoal.findUnique({ where: { id: request.goalId }, include: goalInclude }),
          ctx.prisma.employee.findUnique({ where: { id: request.requestedById }, select: employeeSelect }),
        ]);
        if (!goal) return null;
        return {
          ...request,
          goal: (await addGoalChangeFlags(ctx, [goal]))[0],
          requester,
          keyResultName: goal.keyResults.find((result) => result.id === request.keyResultId)?.name ?? null,
          requestedChanges: request.payload === null ? null : JSON.stringify(request.payload),
          createdAt: request.createdAt.toISOString(),
        };
      }));
      return mapped.filter((row) => row !== null);
    },
    goal: async (_: unknown, args: { id: string }, ctx: GraphQLContext) => {
      requireAuth(ctx);
      const allowed = await allowedEmployeeIds(ctx);
      const row = await ctx.prisma.performanceGoal.findFirst({
        where: { id: args.id, OR: [{ employeeId: { in: allowed } }, { scope: "ORGANIZATION" }] },
        include: goalInclude,
      });
      if (!row) throw fail("Goal not found", "NOT_FOUND");
      return (await addGoalChangeFlags(ctx, [row]))[0];
    },
  },
  Mutation: {
    createGoal: async (_: unknown, args: { input: z.infer<typeof goalInput> }, ctx: GraphQLContext) => {
      const actor = requireAuth(ctx);
      const input = parseInput(goalInput, args.input);
      const scope = input.scope ?? "INDIVIDUAL";
      const employeeId = scope === "ORGANIZATION" ? null : input.employeeId ?? await ctx.getViewerEmployeeId();
      const actorEmployeeId = await ctx.getViewerEmployeeId();
      if (scope === "ORGANIZATION") {
        if (!isHr(actor.role)) throw fail("Only HR can create organization-wide goals", "FORBIDDEN");
        if (input.employeeId) throw fail("Organization-wide goals cannot have an individual owner");
      } else {
        if (!employeeId) throw fail("No employee profile is linked to this account", "FORBIDDEN");
        if (actor.role === "MANAGER" && employeeId !== actorEmployeeId) {
          const directReport = await ctx.prisma.employee.findFirst({
            where: { id: employeeId, managerId: actorEmployeeId },
            select: { id: true },
          });
          if (!directReport) throw fail("Managers can assign objectives only to their direct reports", "FORBIDDEN");
        } else if (actor.role === "EMPLOYEE" && employeeId !== actorEmployeeId) {
          throw fail("Employees can create objectives only for themselves", "FORBIDDEN");
        } else {
          await assertEmployeeAccess(ctx, employeeId);
        }
      }
      const startsAt = parseDate(input.startsAt);
      const dueAt = parseDate(input.dueAt);
      if (dueAt < new Date(new Date().toISOString().slice(0, 10))) throw fail("A new goal's due date cannot be in the past");
      if (dueAt < startsAt) throw fail("Goal due date must be on or after its start date");
      return ctx.prisma.$transaction(async (tx) => {
        const goal = await tx.performanceGoal.create({
          data: {
            employeeId, scope, title: input.title, description: input.description ?? null,
            target: input.target, priority: input.priority, startsAt, dueAt,
            ...(input.successMetric ? { successMetric: { create: metricData(input.successMetric) } } : {}),
            ...(input.keyResults ? { keyResults: { create: input.keyResults.map((name, position) => ({ name, position })) } } : {}),
            history: { create: {
              actorId: actorEmployeeId,
              progress: 0,
              status: "NOT_STARTED",
              comment: scope === "INDIVIDUAL" && employeeId === actorEmployeeId
                ? SUBMITTED_FOR_APPROVAL
                : actor.role === "MANAGER" && employeeId !== actorEmployeeId
                  ? "Goal assigned by manager"
                  : "Goal created",
            } },
          },
          include: goalInclude,
        });
        if (employeeId && employeeId !== actorEmployeeId) {
          await notifyObjective(tx, [employeeId], actorEmployeeId, {
            type: "OBJECTIVE_ASSIGNED",
            title: "A new objective was assigned to you",
            body: goal.title,
            entity: "PerformanceGoal",
            entityId: goal.id,
            link: "/me/performance/objectives",
          });
        } else if (employeeId && approvalStatus(goal.history) === "PENDING") {
          await notifyObjective(tx, await submissionRecipients(tx, employeeId), actorEmployeeId, {
            type: "OBJECTIVE_APPROVAL_REQUESTED",
            title: "Objective awaiting your review",
            body: goal.title,
            entity: "PerformanceGoal",
            entityId: goal.id,
            link: "/inbox?tab=action",
          });
        }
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
          include: { history: true, keyResults: true },
        });
        if (!existing) throw fail("Goal not found", "NOT_FOUND");
        if (existing.scope === "ORGANIZATION" && !isHr(actor.role)) throw fail("Only HR can edit organization-wide goals", "FORBIDDEN");
        if (existing.status === "COMPLETED" || existing.status === "CANCELLED") throw fail("A completed or cancelled goal cannot be changed", "CONFLICT");
        const viewerEmployeeId = await ctx.getViewerEmployeeId();
        const currentApprovalStatus = approvalStatus(existing.history);
        if (currentApprovalStatus === "PENDING" && input.keyResults !== undefined) {
          const remainingNames = [...(input.keyResults ?? [])];
          for (const result of existing.keyResults) {
            const index = remainingNames.indexOf(result.name);
            if (index < 0) throw fail("Sub-objectives cannot be removed until the manager approves the objective", "CONFLICT");
            remainingNames.splice(index, 1);
          }
        }
        if (
          actor.role === "EMPLOYEE" &&
          existing.employeeId === viewerEmployeeId &&
          currentApprovalStatus !== "PENDING" &&
          currentApprovalStatus !== "REJECTED"
        ) {
          if (!viewerEmployeeId) throw fail("No employee profile is linked to this account", "FORBIDDEN");
          const requestId = await createGoalChangeRequest(tx, {
            goalId: existing.id,
            type: "EDIT_GOAL",
            payload: input,
            requestedById: viewerEmployeeId,
          });
          await notifyObjective(tx, await submissionRecipients(tx, viewerEmployeeId), viewerEmployeeId, {
            type: "OBJECTIVE_CHANGE_REQUESTED",
            title: "Objective changes awaiting your review",
            body: existing.title,
            entity: "GoalChangeRequest",
            entityId: requestId,
            link: "/inbox?tab=action",
          });
          return tx.performanceGoal.findUnique({ where: { id: existing.id }, include: goalInclude });
        }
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
        let goal = await tx.performanceGoal.update({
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
          const existingByName = new Map<string, typeof existing.keyResults>();
          for (const result of existing.keyResults) {
            const values = existingByName.get(result.name) ?? [];
            values.push(result);
            existingByName.set(result.name, values);
          }
          const retainedIds = new Set<string>();
          const newResults: { goalId: string; name: string; position: number }[] = [];
          for (const [position, name] of (input.keyResults ?? []).entries()) {
            const existingResult = existingByName.get(name)?.shift();
            if (existingResult) {
              retainedIds.add(existingResult.id);
              if (existingResult.position !== position) {
                await tx.goalKeyResult.update({
                  where: { id: existingResult.id },
                  data: { position },
                });
              }
            } else {
              newResults.push({ goalId: goal.id, name, position });
            }
          }
          const removedIds = existing.keyResults
            .filter((result) => !retainedIds.has(result.id))
            .map((result) => result.id);
          if (removedIds.length) {
            await tx.goalKeyResult.deleteMany({ where: { id: { in: removedIds } } });
          }
          for (const result of newResults) {
            await tx.goalKeyResult.create({ data: result });
          }
          const currentResults = await loadGoalKeyResultProgress(tx, goal.id);
          const currentApprovalStatus = approvalStatus(existing.history);
          if (currentApprovalStatus === "NOT_REQUIRED" || currentApprovalStatus === "APPROVED") {
            const hadSubObjectives = existing.keyResults.length > 0;
            const progress = currentResults.length
              ? progressFromKeyResults(currentResults)
              : hadSubObjectives ? 0 : goal.progress;
            const status = currentResults.length || hadSubObjectives ? progressStatus(progress) : goal.status;
            goal = await tx.performanceGoal.update({
              where: { id: goal.id },
              data: { progress, status },
              include: goalInclude,
            });
            if (progress !== existing.progress) {
              await tx.goalHistory.create({
                data: {
                  goalId: goal.id,
                  actorId: await ctx.getViewerEmployeeId(),
                  progress,
                  status,
                  comment: "Progress recalculated from sub-objectives",
                },
              });
            }
          }
        }
        if (currentApprovalStatus === "REJECTED" && existing.employeeId === viewerEmployeeId) {
          await tx.goalHistory.create({
            data: {
              goalId: goal.id,
              actorId: viewerEmployeeId,
              progress: goal.progress,
              status: goal.status,
              comment: RESUBMITTED_FOR_APPROVAL,
              createdAt: nextHistoryTime(existing.history),
            },
          });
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
          include: { history: true },
        });
        if (!goal) throw fail("Goal not found", "NOT_FOUND");
        if (goal.scope === "ORGANIZATION" && !canManageAll) throw fail("Only HR can delete organization-wide goals", "FORBIDDEN");
        if (actor.role === "EMPLOYEE" && goal.employeeId === viewerId && viewerId) {
          const currentApprovalStatus = approvalStatus(goal.history);
          if (currentApprovalStatus === "PENDING" || currentApprovalStatus === "REJECTED") {
            throw fail("An objective must be approved before requesting deletion", "CONFLICT");
          }
          const requestId = await createGoalChangeRequest(tx, {
            goalId: goal.id,
            type: "DELETE_GOAL",
            requestedById: viewerId,
          });
          await notifyObjective(tx, await submissionRecipients(tx, viewerId), viewerId, {
            type: "OBJECTIVE_CHANGE_REQUESTED",
            title: "Objective removal awaiting your review",
            body: goal.title,
            entity: "GoalChangeRequest",
            entityId: requestId,
            link: "/inbox?tab=action",
          });
          return true;
        }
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
    addGoalKeyResult: async (
      _: unknown,
      args: { goalId: string; input: z.infer<typeof goalKeyResultCreateInput> },
      ctx: GraphQLContext,
    ) => {
      const actor = requireAuth(ctx);
      const input = parseInput(goalKeyResultCreateInput, args.input);
      const allowed = await allowedEmployeeIds(ctx);
      return ctx.prisma.$transaction(async (tx) => {
        const goal = await tx.performanceGoal.findFirst({
          where: { id: args.goalId, OR: [{ employeeId: { in: allowed } }, { scope: "ORGANIZATION" }] },
          include: { history: true, keyResults: true },
        });
        if (!goal) throw fail("Objective not found", "NOT_FOUND");
        if (goal.scope === "ORGANIZATION" && !isHr(actor.role)) {
          throw fail("Only HR can manage organization-wide objectives", "FORBIDDEN");
        }
        if (goal.status === "COMPLETED" || goal.status === "CANCELLED") {
          throw fail("A completed or cancelled objective cannot be changed", "CONFLICT");
        }
        const currentApprovalStatus = approvalStatus(goal.history);
        const viewerEmployeeId = await ctx.getViewerEmployeeId();
        const isEmployeeOwner = actor.role === "EMPLOYEE" &&
          goal.employeeId !== null &&
          goal.employeeId === viewerEmployeeId;
        const needsReview = isEmployeeOwner &&
          currentApprovalStatus !== "PENDING" &&
          currentApprovalStatus !== "REJECTED";

        if (needsReview) {
          const requestId = await createGoalChangeRequest(tx, {
            goalId: goal.id,
            type: "EDIT_KEY_RESULT",
            payload: input,
            requestedById: viewerEmployeeId,
          });
          await notifyObjective(tx, await submissionRecipients(tx, viewerEmployeeId), viewerEmployeeId, {
            type: "OBJECTIVE_CHANGE_REQUESTED",
            title: "New sub-objective awaiting your review",
            body: input.name,
            entity: "GoalChangeRequest",
            entityId: requestId,
            link: "/inbox?tab=action",
          });
          return true;
        }

        await createGoalKeyResult(tx, goal.id, input);
        if (currentApprovalStatus === "NOT_REQUIRED" || currentApprovalStatus === "APPROVED") {
          const progress = progressFromKeyResults(await loadGoalKeyResultProgress(tx, goal.id));
          await tx.performanceGoal.update({
            where: { id: goal.id },
            data: { progress, status: progressStatus(progress) },
          });
        }
        if (currentApprovalStatus === "REJECTED" && isEmployeeOwner && viewerEmployeeId) {
          await tx.goalHistory.create({
            data: {
              goalId: goal.id,
              actorId: viewerEmployeeId,
              progress: goal.progress,
              status: goal.status,
              comment: RESUBMITTED_FOR_APPROVAL,
              createdAt: nextHistoryTime(goal.history),
            },
          });
          await notifyObjective(tx, await submissionRecipients(tx, viewerEmployeeId), viewerEmployeeId, {
            type: "OBJECTIVE_APPROVAL_REQUESTED",
            title: "Objective resubmitted for your review",
            body: goal.title,
            entity: "PerformanceGoal",
            entityId: goal.id,
            link: "/inbox?tab=action",
          });
        }
        await writeAudit(tx, actor.id, {
          action: "performance.goal.key-result.create",
          entity: "PerformanceGoal",
          entityId: goal.id,
          changes: input as Prisma.InputJsonValue,
        });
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
        const goal = await tx.performanceGoal.findUnique({
          where: { id: args.goalId },
          include: { history: true, keyResults: true },
        });
        if (!goal) throw fail("Goal not found", "NOT_FOUND");
        const currentApprovalStatus = approvalStatus(goal.history);
        const progressOnly = Object.keys(input).every((key) => key === "progress" || key === "completed" || key === "comment");
        if (goal.status === "CANCELLED" || (goal.status === "COMPLETED" && !progressOnly)) {
          throw fail("A completed or cancelled goal cannot be changed", "CONFLICT");
        }
        const viewerEmployeeId = await ctx.getViewerEmployeeId();
        const isEmployeeOwner = actor.role === "EMPLOYEE" && goal.employeeId !== null && goal.employeeId === viewerEmployeeId;
        const needsReview = isEmployeeOwner &&
          currentApprovalStatus !== "PENDING" &&
          currentApprovalStatus !== "REJECTED" &&
          !progressOnly;
        let directInput = input;
        if (needsReview) {
          const { progress, completed, ...requestedChanges } = input;
          directInput = {
            ...(progress !== undefined ? { progress } : {}),
            ...(completed !== undefined ? { completed } : {}),
          };
          const requestId = await createGoalChangeRequest(tx, {
            goalId: goal.id,
            keyResultId: args.keyResultId,
            type: "EDIT_KEY_RESULT",
            payload: requestedChanges,
            requestedById: viewerEmployeeId!,
          });
          await notifyObjective(tx, await submissionRecipients(tx, viewerEmployeeId!), viewerEmployeeId, {
            type: "OBJECTIVE_CHANGE_REQUESTED",
            title: "Sub-objective changes awaiting your review",
            body: goal.keyResults.find((result) => result.id === args.keyResultId)?.name ?? goal.title,
            entity: "GoalChangeRequest",
            entityId: requestId,
            link: "/inbox?tab=action",
          });
        }
        const keyResult = await applyGoalKeyResultEdit(tx, args.keyResultId, directInput);
        const keyResults = await loadGoalKeyResultProgress(tx, goal.id);
        const canRecalculateParent = currentApprovalStatus === "NOT_REQUIRED" || currentApprovalStatus === "APPROVED";
        let parentProgress = goal.progress;
        let parentStatus = goal.status;
        if (canRecalculateParent) {
          const progress = progressFromKeyResults(keyResults);
          const status = progressStatus(progress);
          parentProgress = progress;
          parentStatus = status;
          await tx.performanceGoal.update({
            where: { id: goal.id },
            data: { progress, status },
          });
        }
        if (input.comment?.trim() || (canRecalculateParent && parentProgress !== goal.progress)) {
          await tx.goalHistory.create({
            data: {
              goalId: goal.id,
              actorId: await ctx.getViewerEmployeeId(),
              progress: parentProgress,
              status: parentStatus,
              comment: input.comment?.trim() || "Progress recalculated from sub-objectives",
            },
          });
        }
        if (currentApprovalStatus === "REJECTED" && isEmployeeOwner && !progressOnly) {
          await tx.goalHistory.create({
            data: {
              goalId: goal.id,
              actorId: viewerEmployeeId,
              progress: goal.progress,
              status: goal.status,
              comment: RESUBMITTED_FOR_APPROVAL,
              createdAt: nextHistoryTime(goal.history),
            },
          });
          await notifyObjective(tx, await submissionRecipients(tx, viewerEmployeeId), viewerEmployeeId, {
            type: "OBJECTIVE_APPROVAL_REQUESTED",
            title: "Objective resubmitted for your review",
            body: goal.title,
            entity: "PerformanceGoal",
            entityId: goal.id,
            link: "/inbox?tab=action",
          });
        }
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
        const goal = await tx.performanceGoal.findUnique({
          where: { id: args.goalId },
          include: { history: true, keyResults: true },
        });
        if (!goal) throw fail("Goal not found", "NOT_FOUND");
        const viewerEmployeeId = await ctx.getViewerEmployeeId();
        if (actor.role === "EMPLOYEE" && goal.employeeId !== null && goal.employeeId === viewerEmployeeId) {
          const requestId = await createGoalChangeRequest(tx, {
            goalId: goal.id,
            keyResultId: args.keyResultId,
            type: "DELETE_KEY_RESULT",
            requestedById: viewerEmployeeId,
          });
          await notifyObjective(tx, await submissionRecipients(tx, viewerEmployeeId), viewerEmployeeId, {
            type: "OBJECTIVE_CHANGE_REQUESTED",
            title: "Sub-objective removal awaiting your review",
            body: goal.keyResults.find((result) => result.id === args.keyResultId)?.name ?? goal.title,
            entity: "GoalChangeRequest",
            entityId: requestId,
            link: "/inbox?tab=action",
          });
          return true;
        }
        if (goal.status === "COMPLETED" || goal.status === "CANCELLED") {
          throw fail("A completed or cancelled goal cannot be changed", "CONFLICT");
        }
        await tx.goalKeyResult.delete({ where: { id: args.keyResultId } });
        const keyResults = await loadGoalKeyResultProgress(tx, goal.id);
        const currentApprovalStatus = approvalStatus(goal.history);
        if (currentApprovalStatus === "NOT_REQUIRED" || currentApprovalStatus === "APPROVED") {
          const progress = progressFromKeyResults(keyResults);
          const status = progressStatus(progress);
          await tx.performanceGoal.update({ where: { id: goal.id }, data: { progress, status } });
          if (progress !== goal.progress) {
            await tx.goalHistory.create({
              data: {
                goalId: goal.id,
                actorId: await ctx.getViewerEmployeeId(),
                progress,
                status,
                comment: "Progress recalculated from sub-objectives",
              },
            });
          }
        }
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
        const [history, keyResultCount] = await Promise.all([
          tx.goalHistory.findMany({ where: { goalId: existing.id }, select: { comment: true } }),
          tx.goalKeyResult.count({ where: { goalId: existing.id } }),
        ]);
        if ((approvalStatus(history) === "PENDING" || approvalStatus(history) === "REJECTED") && input.progress !== existing.progress) {
          throw fail("This objective must be approved before progress can be updated", "CONFLICT");
        }
        if (keyResultCount > 0 && input.progress !== existing.progress) {
          throw fail("Objective progress is calculated from sub-objective completion", "BAD_USER_INPUT");
        }
        if (existing.status === "COMPLETED" || existing.status === "CANCELLED") throw fail("A completed or cancelled goal cannot be updated", "CONFLICT");
        if (new Date(new Date().toISOString().slice(0, 10)) > existing.dueAt) throw fail("Goal progress cannot be updated after its due date", "CONFLICT");
        const status = input.progress === 100 ? "COMPLETED" : input.progress > 0 ? "IN_PROGRESS" : "NOT_STARTED";
        const goal = await tx.performanceGoal.update({ where: { id: existing.id }, data: { progress: input.progress, status }, include: goalInclude });
        await tx.goalHistory.create({ data: { goalId: existing.id, actorId: await ctx.getViewerEmployeeId(), progress: input.progress, status, comment: input.comment ?? null } });
        await writeAudit(tx, actor.id, { action: "performance.goal.progress", entity: "PerformanceGoal", entityId: goal.id, changes: { progress: input.progress, status } });
        return goal;
      });
    },
    reviewGoal: async (_: unknown, args: z.infer<typeof approvalDecisionInput>, ctx: GraphQLContext) => {
      const actor = requireAuth(ctx);
      if (!isHr(actor.role) && actor.role !== "MANAGER") {
        throw fail("Only managers and HR can review objectives", "FORBIDDEN");
      }
      const input = parseInput(approvalDecisionInput, args);
      const reviewerId = await ctx.getViewerEmployeeId();
      if (!reviewerId) throw fail("No employee profile is linked to this account", "FORBIDDEN");
      return ctx.prisma.$transaction(async (tx) => {
        const goal = await tx.performanceGoal.findUnique({
          where: { id: input.id },
          include: { employee: { select: { id: true, managerId: true } }, history: true },
        });
        if (!goal) throw fail("Goal not found", "NOT_FOUND");
        if (!goal.employee || goal.employee.id === reviewerId) throw fail("You cannot review your own objective", "FORBIDDEN");
        if (!isHr(actor.role) && goal.employee.managerId !== reviewerId) throw fail("Forbidden", "FORBIDDEN");
        if (approvalStatus(goal.history) !== "PENDING") throw fail("Objective is not available for review", "CONFLICT");
        const approved = input.decision === "APPROVE";
        const progress = approved
          ? progressFromKeyResults(await loadGoalKeyResultProgress(tx, goal.id))
          : goal.progress;
        const status = approved ? progressStatus(progress) : goal.status;
        const updated = await tx.performanceGoal.updateMany({
          where: { id: goal.id, updatedAt: goal.updatedAt },
          data: { progress, status },
        });
        if (updated.count !== 1) throw fail("Objective is no longer available for review", "CONFLICT");
        await tx.goalHistory.create({
          data: {
            goalId: goal.id,
            actorId: reviewerId,
            progress,
            status,
            comment: approved
              ? APPROVED_COMMENT
              : `${REJECTED_COMMENT}:${input.note?.trim() || "No review note provided"}`,
            createdAt: nextHistoryTime(goal.history),
          },
        });
        await writeAudit(tx, actor.id, {
          action: approved ? "performance.goal.approve" : "performance.goal.reject",
          entity: "PerformanceGoal",
          entityId: goal.id,
          changes: { decision: input.decision, note: input.note ?? null, progress },
        });
        await notifyObjective(tx, [goal.employee.id], reviewerId, {
          type: "OBJECTIVE_REVIEWED",
          title: approved ? "Your objective was approved" : "Your objective was rejected",
          body: goal.title,
          entity: "PerformanceGoal",
          entityId: goal.id,
          link: "/me/performance/objectives",
        });
        return tx.performanceGoal.findUnique({ where: { id: goal.id }, include: goalInclude });
      });
    },
    reviewGoalChangeRequest: async (
      _: unknown,
      args: { id: string; decision: "APPROVE" | "REJECT"; note?: string | null },
      ctx: GraphQLContext,
    ) => {
      const actor = requireAuth(ctx);
      if (!isHr(actor.role) && actor.role !== "MANAGER") {
        throw fail("Only managers and HR can review objective changes", "FORBIDDEN");
      }
      const input = parseInput(approvalDecisionInput, args);
      const reviewerId = await ctx.getViewerEmployeeId();
      if (!reviewerId) throw fail("No employee profile is linked to this account", "FORBIDDEN");
      return ctx.prisma.$transaction(async (tx) => {
        const [request] = await tx.$queryRaw<{
          id: string;
          goalId: string;
          keyResultId: string | null;
          type: GoalChangeRequestType;
          payload: unknown;
          requestedById: string;
        }[]>(Prisma.sql`
          SELECT "id", "goalId", "keyResultId", "type", "payload", "requestedById"
          FROM "GoalChangeRequest"
          WHERE "id" = ${input.id} AND "status" = 'PENDING'::"GoalChangeStatus"
          FOR UPDATE
        `);
        if (!request) throw fail("Objective change request is no longer available", "CONFLICT");
        const goal = await tx.performanceGoal.findUnique({
          where: { id: request.goalId },
          include: { employee: { select: { id: true, managerId: true } }, history: true, keyResults: true },
        });
        if (!goal?.employee) throw fail("Objective owner was not found", "NOT_FOUND");
        if (goal.employee.id === reviewerId) throw fail("You cannot review your own objective", "FORBIDDEN");
        if (!isHr(actor.role) && goal.employee.managerId !== reviewerId) throw fail("Forbidden", "FORBIDDEN");
        const approved = input.decision === "APPROVE";
        const note = input.note?.trim() || null;

        if (approved) {
          if (request.type === "DELETE_GOAL") {
            await writeAudit(tx, actor.id, {
              action: "performance.goal.delete.approve",
              entity: "PerformanceGoal",
              entityId: goal.id,
              changes: { requestId: request.id },
            });
            await tx.$executeRaw`
              UPDATE "GoalChangeRequest"
              SET "status" = 'APPROVED'::"GoalChangeStatus", "reviewedById" = ${reviewerId}, "reviewedAt" = CURRENT_TIMESTAMP
              WHERE "id" = ${request.id}
            `;
            await notifyObjective(tx, [goal.employee.id], reviewerId, {
              type: "OBJECTIVE_REVIEWED",
              title: "Your objective removal was approved",
              body: goal.title,
              entity: "PerformanceGoal",
              entityId: goal.id,
              link: "/me/performance/objectives",
            });
            await tx.performanceGoal.delete({ where: { id: goal.id } });
            return true;
          }
          if (request.type === "DELETE_KEY_RESULT") {
            if (!request.keyResultId) throw fail("Sub-objective removal request is invalid", "BAD_USER_INPUT");
            await tx.goalKeyResult.delete({ where: { id: request.keyResultId } });
            const currentApprovalStatus = approvalStatus(goal.history);
            if (currentApprovalStatus === "NOT_REQUIRED" || currentApprovalStatus === "APPROVED") {
              const progress = progressFromKeyResults(await loadGoalKeyResultProgress(tx, goal.id));
              const status = progressStatus(progress);
              await tx.performanceGoal.update({ where: { id: goal.id }, data: { progress, status } });
              if (progress !== goal.progress) {
                await tx.goalHistory.create({
                  data: {
                    goalId: goal.id,
                    actorId: reviewerId,
                    progress,
                    status,
                    comment: "Progress recalculated from sub-objectives",
                  },
                });
              }
            }
          } else if (request.type === "EDIT_GOAL") {
            const changes = parseInput(goalUpdateInput, request.payload);
            await applyGoalEdit(tx, goal, changes);
          } else if (request.type === "EDIT_KEY_RESULT") {
            if (request.keyResultId) {
              const changes = parseInput(goalKeyResultUpdateInput, request.payload);
              await applyGoalKeyResultEdit(tx, request.keyResultId, changes);
            } else {
              const changes = parseInput(goalKeyResultCreateInput, request.payload);
              await createGoalKeyResult(tx, goal.id, changes);
            }
            const currentApprovalStatus = approvalStatus(goal.history);
            if (currentApprovalStatus === "NOT_REQUIRED" || currentApprovalStatus === "APPROVED") {
              const progress = progressFromKeyResults(await loadGoalKeyResultProgress(tx, goal.id));
              const status = progressStatus(progress);
              await tx.performanceGoal.update({ where: { id: goal.id }, data: { progress, status } });
            }
          }
        }

        await tx.$executeRaw`
          UPDATE "GoalChangeRequest"
          SET
            "status" = CAST(${approved ? "APPROVED" : "REJECTED"} AS "GoalChangeStatus"),
            "note" = ${note},
            "reviewedById" = ${reviewerId},
            "reviewedAt" = CURRENT_TIMESTAMP
          WHERE "id" = ${request.id}
        `;
        await writeAudit(tx, actor.id, {
          action: approved ? "performance.goal.change.approve" : "performance.goal.change.reject",
          entity: "GoalChangeRequest",
          entityId: request.id,
          changes: { decision: input.decision, note, type: request.type },
        });
        await notifyObjective(tx, [goal.employee.id], reviewerId, {
          type: "OBJECTIVE_REVIEWED",
          title: approved ? "Your objective changes were approved" : "Your objective changes were rejected",
          body: goal.title,
          entity: "PerformanceGoal",
          entityId: goal.id,
          link: "/me/performance/objectives",
        });
        return true;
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

