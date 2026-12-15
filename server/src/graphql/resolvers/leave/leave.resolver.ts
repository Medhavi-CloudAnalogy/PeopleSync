import { z } from "zod";
import { GraphQLError } from "graphql";
import type { Prisma, Role } from "@prisma/client";
import type { GraphQLContext } from "../../context";
import { requireAuth, requireRole } from "../../../utils/guards";
import { ensureLeaveBalances, ensureYearIfEmpty } from "../../../utils/leaveBalances";
import { parseInput, pageInput } from "../../../utils/validation";
import { writeAudit } from "../../../utils/audit";
import { notify, publishNotificationRefresh, reviewerNotificationRecipients } from "../../../utils/notifications";
import { companyDate } from "../../../utils/attendance";
import {
  accruedSoFar,
  availableDays,
  countLeaveDays,
  daysUntil,
  leaveOverlaps,
  parseDate,
  weekdaysBetween,
} from "../../../utils/leave";
import { countPendingApprovals } from "../../../utils/approvals";

const PRIVILEGED: Role[] = ["SUPER_ADMIN", "ADMIN", "HR"];
const DEFAULT_TZ = "Asia/Kolkata";

const fail = (message: string, code: "BAD_USER_INPUT" | "FORBIDDEN" | "NOT_FOUND") =>
  new GraphQLError(message, { extensions: { code } });

const dateStr = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD");
const leaveStatus = z.enum(["PENDING", "APPROVED", "REJECTED", "CANCELLED"]);
const leaveAccrual = z.enum(["UPFRONT", "MONTHLY"]);
const leaveDecision = z.enum(["APPROVE", "REJECT"]);
const calendarScope = z.enum(["MINE", "TEAM", "ORG"]);
const calendarGroup = z.enum(["TRAINEE", "PERMANENT"]);

const typeBody = z.object({
  name: z.string().trim().min(2).max(60),
  code: z.string().trim().min(1).max(10).toUpperCase(),
  annualQuota: z.number().min(0).max(365),
  description: z.string().trim().max(500).nullish(),
  isPaid: z.boolean().nullish(),
  isUnlimited: z.boolean().nullish(),
  accrual: leaveAccrual.nullish(),
  carryForward: z.boolean().nullish(),
  maxCarryForward: z.number().min(0).max(365).nullish(),
  allowHalfDay: z.boolean().nullish(),
  maxConsecutiveDays: z.number().int().min(1).max(365).nullish(),
  minNoticeDays: z.number().int().min(0).max(365).nullish(),
  backdatedLimitDays: z.number().int().min(0).max(365).nullish(),
  applicableGender: z.enum(["MALE", "FEMALE", "OTHER"]).nullish(),
  isActive: z.boolean().nullish(),
});
const createTypeArgs = z.object({ input: typeBody });
const typeUpdateBody = typeBody.partial().refine(
  (input) => Object.values(input).some((value) => value !== undefined),
  "At least one field must be provided",
);
const updateTypeArgs = z.object({ id: z.string().min(1).max(50), input: typeUpdateBody });
const activeArgs = z.object({ id: z.string().min(1).max(50), isActive: z.boolean() });
const yearArgs = z.object({ year: z.number().int().min(2000).max(2100).nullish() });
const allocateArgs = z.object({ year: z.number().int().min(2000).max(2100) });
const statusFilter = z.object({ status: leaveStatus.nullish() });
const requestListArgs = pageInput.extend({
  status: leaveStatus.nullish(),
  year: z.number().int().min(2000).max(2100).nullish(),
});
const approvalListArgs = pageInput;
const leaveTypesArgs = z.object({ includeInactive: z.boolean().nullish() });
const employeeBalanceArgs = z.object({
  employeeId: z.string().min(1).max(50),
  year: z.number().int().min(2000).max(2100).nullish(),
});
const calendarArgs = z.object({
  from: dateStr,
  to: dateStr,
  scope: calendarScope.nullish(),
});
const annualCalendarArgs = z.object({
  year: z.number().int().min(2000).max(2100),
  group: calendarGroup.nullish(),
});
const calendarDayBody = z.object({
  year: z.number().int().min(2000).max(2100),
  date: dateStr.refine((value) => {
    const parsed = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
  }, "Enter a valid date"),
  name: z.string().trim().min(2).max(120),
  group: calendarGroup,
}).refine((input) => input.date.slice(0, 4) === String(input.year), "Date must be within the selected year");
const saveCalendarDayArgs = z.object({
  id: z.string().min(1).max(50).nullish(),
  input: calendarDayBody,
});
const calendarEmployeeArgs = z.object({
  search: z.string().trim().max(100).nullish(),
});
const assignCalendarGroupArgs = z.object({
  employeeId: z.string().min(1).max(50),
  group: calendarGroup,
});
const idArgs = z.object({ id: z.string().min(1).max(50) });
const cancelArgs = idArgs.extend({ reason: z.string().trim().max(500).nullish() });
const reviewArgs = z.object({
  id: z.string().min(1).max(50),
  decision: leaveDecision.nullish(),
  approve: z.boolean().nullish(),
  note: z.string().trim().max(500).nullish(),
});
const adjustBalanceArgs = z.object({
  input: z.object({
    employeeId: z.string().min(1).max(50),
    leaveTypeId: z.string().min(1).max(50),
    year: z.number().int().min(2000).max(2100),
    days: z.number().min(-365).max(365)
      .refine((value) => value !== 0, "Days can't be zero")
      .refine((value) => Number.isInteger(value * 2), "Use multiples of 0.5"),
    reason: z.string().trim().min(3).max(500),
  }),
});
const applyArgs = z.object({
  input: z.object({
    leaveTypeId: z.string().min(1).max(50),
    fromDate: dateStr,
    toDate: dateStr,
    halfDay: z.enum(["FIRST_HALF", "SECOND_HALF"]).nullish(),
    reason: z.string().trim().min(3).max(500),
  }),
});

const empRef = { select: { id: true, employeeCode: true, firstName: true, lastName: true } } as const;
const requestInclude = {
  leaveType: true,
  employee: {
    select: {
      ...empRef.select,
      manager: { select: empRef.select },
    },
  },
  reviewedBy: empRef,
} satisfies Prisma.LeaveRequestInclude;
const rejectedByManager: Prisma.LeaveRequestWhereInput = {
  status: "REJECTED",
  reviewedBy: { is: { user: { is: { role: "MANAGER" } } } },
};

type RequestRow = Prisma.LeaveRequestGetPayload<{ include: typeof requestInclude }>;
type EmployeeRef = Prisma.EmployeeGetPayload<{ select: typeof empRef.select }>;
type Db = Prisma.TransactionClient;

const toTypeDTO = (t: Prisma.LeaveTypeGetPayload<object>) => ({
  ...t,
  annualQuota: Number(t.annualQuota),
  maxCarryForward: t.maxCarryForward == null ? null : Number(t.maxCarryForward),
});

const toCalendarDayDTO = (day: { id: string; year: number; date: Date; name: string; group: string }) => ({
  ...day,
  date: day.date.toISOString().slice(0, 10),
});

const toRequestDTO = (
  r: RequestRow,
  hideReason = false,
  reviewerFromAudit: EmployeeRef | null = null,
) => ({
  id: r.id,
  leaveType: toTypeDTO(r.leaveType),
  fromDate: r.fromDate.toISOString().slice(0, 10),
  toDate: r.toDate.toISOString().slice(0, 10),
  halfDay: r.halfDay,
  days: Number(r.days),
  reason: hideReason ? "" : r.reason,
  status: r.status,
  reviewNote: r.reviewNote,
  reviewedAt: r.reviewedAt ? r.reviewedAt.toISOString() : null,
  createdAt: r.createdAt.toISOString(),
  employee: {
    id: r.employee.id,
    employeeCode: r.employee.employeeCode,
    firstName: r.employee.firstName,
    lastName: r.employee.lastName,
  },
  reviewedBy: r.reviewedBy ?? reviewerFromAudit ??
    (r.status === "APPROVED" || r.status === "REJECTED" ? r.employee.manager : null),
  cancelledAt: r.cancelledAt ? r.cancelledAt.toISOString() : null,
  cancelReason: r.cancelReason,
});

const yearRange = (year: number) => ({
  gte: parseDate(`${year}-01-01`),
  lte: parseDate(`${year}-12-31`),
});

async function requireViewerEmployeeId(ctx: GraphQLContext) {
  const id = await ctx.getViewerEmployeeId();
  if (!id) throw fail("No employee profile is linked to this account", "FORBIDDEN");
  return id;
}

async function pendingDays(db: Db, employeeId: string, leaveTypeId: string, year: number) {
  const agg = await db.leaveRequest.aggregate({
    _sum: { days: true },
    where: { employeeId, leaveTypeId, status: "PENDING", fromDate: yearRange(year) },
  });
  return Number(agg._sum.days ?? 0);
}

async function leaveBalances(ctx: GraphQLContext, employeeId: string, year: number) {
  if (year === new Date().getUTCFullYear()) {
    const user = requireAuth(ctx);
    const have = await ctx.prisma.leaveBalance.count({ where: { employeeId, year } });
    if (have === 0) await ctx.prisma.$transaction((tx) => ensureYearIfEmpty(tx, employeeId, year, user.id));
  }
  const [balances, pending] = await Promise.all([
    ctx.prisma.leaveBalance.findMany({
      where: { employeeId, year, leaveType: { isActive: true } },
      include: { leaveType: true },
      orderBy: { leaveType: { name: "asc" } },
    }),
    ctx.prisma.leaveRequest.groupBy({
      by: ["leaveTypeId"],
      where: { employeeId, status: "PENDING", fromDate: yearRange(year) },
      _sum: { days: true },
    }),
  ]);
  const pendingMap = new Map(pending.map((p) => [p.leaveTypeId, Number(p._sum.days ?? 0)]));

  return balances.map((b) => {
    const annualQuota = Number(b.leaveType.annualQuota);
    const allocated = Number(b.allocated);
    const carriedOver = Number(b.carriedOver);
    const used = Number(b.used);
    const pend = pendingMap.get(b.leaveTypeId) ?? 0;
    const accrued = accruedSoFar(allocated, b.leaveType.accrual, year, new Date());
    return {
      id: b.id,
      year: b.year,
      leaveType: toTypeDTO(b.leaveType),
      annualQuota,
      accruedSoFar: accrued,
      allocated,
      carriedOver,
      used,
      pending: pend,
      available: availableDays({ allocated, carriedOver, used, pending: pend }, b.leaveType.accrual, year, new Date()),
    };
  });
}

async function requestPage(
  ctx: GraphQLContext,
  where: Prisma.LeaveRequestWhereInput,
  args: unknown,
) {
  const { page, pageSize, search } = parseInput(pageInput, args);
  const filters: Prisma.LeaveRequestWhereInput[] = [where];
  if (search) {
    filters.push({
      OR: [
        { reason: { contains: search, mode: "insensitive" } },
        { leaveType: { name: { contains: search, mode: "insensitive" } } },
        { leaveType: { code: { contains: search, mode: "insensitive" } } },
        { employee: { firstName: { contains: search, mode: "insensitive" } } },
        { employee: { lastName: { contains: search, mode: "insensitive" } } },
      ],
    });
  }
  const filteredWhere: Prisma.LeaveRequestWhereInput = { AND: filters };
  const [rows, total] = await ctx.prisma.$transaction([
    ctx.prisma.leaveRequest.findMany({
      where: filteredWhere,
      include: requestInclude,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    ctx.prisma.leaveRequest.count({ where: filteredWhere }),
  ]);
  const rowsMissingReviewer = rows.filter(
    (row) => !row.reviewedBy && (row.status === "APPROVED" || row.status === "REJECTED"),
  );
  const audits = rowsMissingReviewer.length
    ? await ctx.prisma.auditLog.findMany({
      where: {
        entity: "LeaveRequest",
        entityId: { in: rowsMissingReviewer.map((row) => row.id) },
        action: { in: ["leave.approve", "leave.reject"] },
      },
      select: {
        entityId: true,
        actor: { select: { employee: { select: empRef.select } } },
      },
      orderBy: { createdAt: "desc" },
    })
    : [];
  const reviewerByRequest = new Map<string, EmployeeRef>();
  for (const audit of audits) {
    if (audit.entityId && audit.actor?.employee && !reviewerByRequest.has(audit.entityId)) {
      reviewerByRequest.set(audit.entityId, audit.actor.employee);
    }
  }
  return {
    items: rows.map((row) => toRequestDTO(row, false, reviewerByRequest.get(row.id) ?? null)),
    total,
    page,
    pageSize,
  };
}

export const leaveResolvers = {
  Query: {
    leaveRequest: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      const user = requireAuth(ctx);
      const { id } = parseInput(idArgs, args);
      const viewerId = await ctx.getViewerEmployeeId();
      const request = await ctx.prisma.leaveRequest.findUnique({
        where: { id },
        include: requestInclude,
      });
      if (!request) throw fail("Leave request not found", "NOT_FOUND");

      const privileged = PRIVILEGED.includes(user.role);
      const isOwner = request.employeeId === viewerId;
      const isManager = request.employee.manager?.id === viewerId;
      if (!privileged && !isOwner && !isManager) throw fail("Forbidden", "FORBIDDEN");
      return toRequestDTO(request);
    },

    leaveTypes: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      requireAuth(ctx);
      const { includeInactive } = parseInput(leaveTypesArgs, args);
      const rows = await ctx.prisma.leaveType.findMany({
        where: includeInactive ? undefined : { isActive: true },
        orderBy: { name: "asc" },
      });
      return rows.map(toTypeDTO);
    },

    myLeaveGender: async (_: unknown, __: unknown, ctx: GraphQLContext) => {
      requireAuth(ctx);
      const employeeId = await requireViewerEmployeeId(ctx);
      const employee = await ctx.prisma.employee.findUnique({
        where: { id: employeeId },
        select: { gender: true },
      });
      return employee?.gender ?? null;
    },

    myLeaveBalances: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      requireAuth(ctx);
      const employeeId = await requireViewerEmployeeId(ctx);
      const year = parseInput(yearArgs, args).year ?? new Date().getUTCFullYear();
      return leaveBalances(ctx, employeeId, year);
    },

    employeeLeaveBalances: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      const user = requireAuth(ctx);
      const { employeeId, year: requestedYear } = parseInput(employeeBalanceArgs, args);
      const viewerId = await ctx.getViewerEmployeeId();
      if (!PRIVILEGED.includes(user.role) && employeeId !== viewerId) {
        const employee = await ctx.prisma.employee.findUnique({
          where: { id: employeeId },
          select: { managerId: true },
        });
        if (!employee) throw fail("Employee not found", "NOT_FOUND");
        if (employee.managerId !== viewerId) throw fail("Forbidden", "FORBIDDEN");
      }
      const year = requestedYear ?? new Date().getUTCFullYear();
      return leaveBalances(ctx, employeeId, year);
    },

    myLeaveRequests: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      requireAuth(ctx);
      const employeeId = await requireViewerEmployeeId(ctx);
      const { status, year, ...pageArgs } = parseInput(requestListArgs, args);
      const where: Prisma.LeaveRequestWhereInput = {
        employeeId,
        ...(status && { status }),
        ...(year && { fromDate: yearRange(year) }),
      };
      return requestPage(ctx, where, pageArgs);
    },

    pendingLeaveApprovals: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      const user = requireAuth(ctx);
      const where: Prisma.LeaveRequestWhereInput = PRIVILEGED.includes(user.role)
        ? { OR: [{ status: "PENDING" }, rejectedByManager] }
        : {
          status: "PENDING",
          employee: { managerId: await requireViewerEmployeeId(ctx) },
        };
      return requestPage(ctx, where, args);
    },

    leaveQueue: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      const user = requireAuth(ctx);
      const { status } = parseInput(statusFilter, args);
      const privileged = PRIVILEGED.includes(user.role);
      const where: Prisma.LeaveRequestWhereInput = status
        ? { status }
        : privileged
          ? { OR: [{ status: "PENDING" }, rejectedByManager] }
          : {
            status: "PENDING",
            employee: { managerId: await requireViewerEmployeeId(ctx) },
          };
      if (status && !privileged) {
        where.employee = { managerId: await requireViewerEmployeeId(ctx) }; // direct reports only
      }
      return requestPage(ctx, where, args);
    },

    leaveCalendar: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      const user = requireAuth(ctx);
      const { from, to, scope } = parseInput(calendarArgs, args);
      if (to < from) throw fail("End date is before start date", "BAD_USER_INPUT");
      const viewerId = await ctx.getViewerEmployeeId();
      const privileged = PRIVILEGED.includes(user.role);
      const where: Prisma.LeaveRequestWhereInput = {
        status: "APPROVED",
        fromDate: { lte: parseDate(to) },
        toDate: { gte: parseDate(from) },
      };
      if (scope === "MINE") {
        where.employeeId = await requireViewerEmployeeId(ctx);
      } else if (scope === "TEAM") {
        const employeeId = await requireViewerEmployeeId(ctx);
        where.employee = { OR: [{ id: employeeId }, { managerId: employeeId }] };
      }

      const rows = await ctx.prisma.leaveRequest.findMany({
        where,
        include: requestInclude,
        orderBy: { fromDate: "asc" },
      });
      // reasons are private: only HR and the owner see them
      return rows.map((r) => toRequestDTO(r, !(privileged || r.employeeId === viewerId)));
    },

    myLeaveCalendarGroup: async (_: unknown, __: unknown, ctx: GraphQLContext) => {
      requireAuth(ctx);
      const employeeId = await requireViewerEmployeeId(ctx);
      const employee = await ctx.prisma.employee.findUnique({
        where: { id: employeeId },
        select: { leaveCalendarGroup: true },
      });
      if (!employee) throw fail("Employee profile not found", "NOT_FOUND");
      return employee.leaveCalendarGroup;
    },

    leaveCalendarDays: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      const user = requireAuth(ctx);
      const { year, group } = parseInput(annualCalendarArgs, args);
      let selectedGroup = group;
      if (!PRIVILEGED.includes(user.role)) {
        const employeeId = await requireViewerEmployeeId(ctx);
        const employee = await ctx.prisma.employee.findUnique({
          where: { id: employeeId },
          select: { leaveCalendarGroup: true },
        });
        if (!employee) throw fail("Employee profile not found", "NOT_FOUND");
        if (group && group !== employee.leaveCalendarGroup) throw fail("Forbidden", "FORBIDDEN");
        selectedGroup = employee.leaveCalendarGroup;
      }
      if (!selectedGroup) throw fail("Choose a calendar group", "BAD_USER_INPUT");
      const days = await ctx.prisma.leaveCalendarDay.findMany({
        where: { year, group: selectedGroup },
        orderBy: [{ date: "asc" }, { name: "asc" }],
      });
      return days.map(toCalendarDayDTO);
    },

    leaveCalendarEmployees: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      requireRole(ctx, ...PRIVILEGED);
      const { search } = parseInput(calendarEmployeeArgs, args);
      const employees = await ctx.prisma.employee.findMany({
        where: {
          status: { not: "EXITED" },
          ...(search && {
            OR: [
              { firstName: { contains: search, mode: "insensitive" } },
              { lastName: { contains: search, mode: "insensitive" } },
              { employeeCode: { contains: search, mode: "insensitive" } },
            ],
          }),
        },
        select: {
          id: true,
          employeeCode: true,
          firstName: true,
          lastName: true,
          leaveCalendarGroup: true,
        },
        orderBy: [{ firstName: "asc" }, { lastName: "asc" }],
      });
      return employees.map(({ leaveCalendarGroup, ...employee }) => ({
        ...employee,
        group: leaveCalendarGroup,
      }));
    },

    onLeaveToday: async (_: unknown, __: unknown, ctx: GraphQLContext) => {
      requireAuth(ctx);
      const timezone = (await ctx.prisma.company.findFirst({ select: { timezone: true } }))?.timezone ??
        DEFAULT_TZ;
      const today = companyDate(new Date(), timezone);
      const rows = await ctx.prisma.leaveRequest.findMany({
        where: { status: "APPROVED", fromDate: { lte: today }, toDate: { gte: today } },
        select: { halfDay: true, leaveType: { select: { name: true } }, employee: empRef },
        orderBy: { employee: { firstName: "asc" } },
      });
      return rows.map((row) => ({
        employee: row.employee,
        leaveType: row.leaveType.name,
        halfDay: row.halfDay,
      }));
    },

    pendingApprovalsCount: async (_: unknown, __: unknown, ctx: GraphQLContext) => {
      const user = requireAuth(ctx);
      return countPendingApprovals(ctx, user.role);
    },
  },

  Mutation: {
    saveLeaveCalendarDay: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      const actor = requireRole(ctx, "SUPER_ADMIN", "ADMIN");
      const { id, input } = parseInput(saveCalendarDayArgs, args);
      try {
        const day = await ctx.prisma.$transaction(async (tx) => {
          const saved = id
            ? await tx.leaveCalendarDay.update({
              where: { id },
              data: {
                year: input.year,
                date: parseDate(input.date),
                name: input.name,
                group: input.group,
              },
            })
            : await tx.leaveCalendarDay.create({
              data: {
                year: input.year,
                date: parseDate(input.date),
                name: input.name,
                group: input.group,
              },
            });
          await writeAudit(tx, actor.id, {
            action: id ? "leave_calendar_day.update" : "leave_calendar_day.create",
            entity: "LeaveCalendarDay",
            entityId: saved.id,
            changes: { year: input.year, date: input.date, name: input.name, group: input.group },
          });
          return saved;
        });
        return toCalendarDayDTO(day);
      } catch (error) {
        const code = (error as { code?: string }).code;
        if (code === "P2002") throw fail("A calendar entry already exists for that date and group", "BAD_USER_INPUT");
        if (code === "P2025") throw fail("Calendar entry not found", "NOT_FOUND");
        throw error;
      }
    },

    deleteLeaveCalendarDay: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      const actor = requireRole(ctx, "SUPER_ADMIN", "ADMIN");
      const { id } = parseInput(idArgs, args);
      await ctx.prisma.$transaction(async (tx) => {
        const day = await tx.leaveCalendarDay.findUnique({ where: { id } });
        if (!day) throw fail("Calendar entry not found", "NOT_FOUND");
        await tx.leaveCalendarDay.delete({ where: { id } });
        await writeAudit(tx, actor.id, {
          action: "leave_calendar_day.delete",
          entity: "LeaveCalendarDay",
          entityId: id,
          changes: { year: day.year, date: day.date.toISOString().slice(0, 10), name: day.name, group: day.group },
        });
      });
      return true;
    },

    setEmployeeLeaveCalendarGroup: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      const actor = requireRole(ctx, ...PRIVILEGED);
      const { employeeId, group } = parseInput(assignCalendarGroupArgs, args);
      const employee = await ctx.prisma.$transaction(async (tx) => {
        const existing = await tx.employee.findUnique({
          where: { id: employeeId },
          select: { leaveCalendarGroup: true },
        });
        if (!existing) throw fail("Employee not found", "NOT_FOUND");
        const updated = await tx.employee.update({
          where: { id: employeeId },
          data: { leaveCalendarGroup: group },
          select: {
            id: true,
            employeeCode: true,
            firstName: true,
            lastName: true,
            leaveCalendarGroup: true,
          },
        });
        await writeAudit(tx, actor.id, {
          action: "leave_calendar_group.assign",
          entity: "Employee",
          entityId: employeeId,
          changes: { previousGroup: existing.leaveCalendarGroup, group },
        });
        return updated;
      });
      const { leaveCalendarGroup, ...employeeFields } = employee;
      return { ...employeeFields, group: leaveCalendarGroup };
    },

    createLeaveType: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      const user = requireAuth(ctx);
      if (!PRIVILEGED.includes(user.role)) throw fail("Forbidden", "FORBIDDEN");
      const { input } = parseInput(createTypeArgs, args);
      try {
        const t = await ctx.prisma.$transaction(async (tx) => {
          const created = await tx.leaveType.create({
            data: {
              ...input,
              isPaid: input.isPaid ?? true,
              isUnlimited: input.isUnlimited ?? false,
              accrual: input.accrual ?? "UPFRONT",
              carryForward: input.carryForward ?? false,
              allowHalfDay: input.allowHalfDay ?? true,
              minNoticeDays: input.minNoticeDays ?? 0,
              isActive: input.isActive ?? true,
            },
          });
          await writeAudit(tx, user.id, {
            action: "leave_type.create",
            entity: "LeaveType",
            entityId: created.id,
            changes: input,
          });
          return toTypeDTO(created);
        });
        return t;
      } catch (e) {
        if ((e as { code?: string }).code === "P2002") {
          throw fail("A leave type with this name or code already exists", "BAD_USER_INPUT");
        }
        throw e;
      }
    },

    updateLeaveType: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      const user = requireAuth(ctx);
      if (!PRIVILEGED.includes(user.role)) throw fail("Forbidden", "FORBIDDEN");
      const { id, input } = parseInput(updateTypeArgs, args);
      try {
        const t = await ctx.prisma.$transaction(async (tx) => {
          const updated = await tx.leaveType.update({
            where: { id },
            data: {
              ...(input.name !== undefined && { name: input.name }),
              ...(input.code !== undefined && { code: input.code }),
              ...(input.description !== undefined && { description: input.description }),
              ...(input.annualQuota !== undefined && { annualQuota: input.annualQuota }),
              ...(input.isPaid != null && { isPaid: input.isPaid }),
              ...(input.isUnlimited != null && { isUnlimited: input.isUnlimited }),
              ...(input.accrual != null && { accrual: input.accrual }),
              ...(input.carryForward != null && { carryForward: input.carryForward }),
              ...(input.maxCarryForward !== undefined && { maxCarryForward: input.maxCarryForward }),
              ...(input.allowHalfDay != null && { allowHalfDay: input.allowHalfDay }),
              ...(input.maxConsecutiveDays !== undefined && { maxConsecutiveDays: input.maxConsecutiveDays }),
              ...(input.minNoticeDays != null && { minNoticeDays: input.minNoticeDays }),
              ...(input.backdatedLimitDays !== undefined && { backdatedLimitDays: input.backdatedLimitDays }),
              ...(input.applicableGender !== undefined && { applicableGender: input.applicableGender }),
              ...(input.isActive != null && { isActive: input.isActive }),
            },
          });
          await writeAudit(tx, user.id, {
            action: "leave_type.update",
            entity: "LeaveType",
            entityId: id,
            changes: input,
          });
          return toTypeDTO(updated);
        });
        return t;
      } catch (e) {
        const code = (e as { code?: string }).code;
        if (code === "P2002") throw fail("A leave type with this name or code already exists", "BAD_USER_INPUT");
        if (code === "P2025") throw fail("Leave type not found", "NOT_FOUND");
        throw e;
      }
    },

    setLeaveTypeActive: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      const user = requireAuth(ctx);
      if (!PRIVILEGED.includes(user.role)) throw fail("Forbidden", "FORBIDDEN");
      const { id, isActive } = parseInput(activeArgs, args);
      try {
        const t = await ctx.prisma.$transaction(async (tx) => {
          const updated = await tx.leaveType.update({ where: { id }, data: { isActive } });
          await writeAudit(tx, user.id, {
            action: "leave_type.set_active",
            entity: "LeaveType",
            entityId: id,
            changes: { isActive },
          });
          return toTypeDTO(updated);
        });
        return t;
      } catch (e) {
        if ((e as { code?: string }).code === "P2025") throw fail("Leave type not found", "NOT_FOUND");
        throw e;
      }
    },

    // Creates missing balances for all active employees; safe to re-run
    allocateLeaveBalances: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      const user = requireAuth(ctx);
      if (!PRIVILEGED.includes(user.role)) throw fail("Forbidden", "FORBIDDEN");
      const { year } = parseInput(allocateArgs, args);

      return ctx.prisma.$transaction(async (tx) => {
        const employees = await tx.employee.findMany({ where: { status: "ACTIVE" }, select: { id: true, gender: true } });
        const created = await ensureLeaveBalances(tx, employees, year);
        await writeAudit(tx, user.id, {
          action: "leave_balance.allocate",
          entity: "LeaveBalance",
          entityId: String(year),
          changes: { year, created },
        });
        return created;
      }, { timeout: 20_000 });
    },

    applyLeave: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      const user = requireAuth(ctx);
      const { input } = parseInput(applyArgs, args);
      const employeeId = await requireViewerEmployeeId(ctx);
      const timezone = (await ctx.prisma.company.findFirst({ select: { timezone: true } }))?.timezone ??
        DEFAULT_TZ;
      const today = companyDate(new Date(), timezone);

      const from = parseDate(input.fromDate);
      const to = parseDate(input.toDate);
      if (to < from) throw fail("End date is before start date", "BAD_USER_INPUT");
      if (from.getUTCFullYear() !== to.getUTCFullYear()) {
        throw fail("Split leave that spans two years into separate requests", "BAD_USER_INPUT");
      }
      if (input.halfDay && input.fromDate !== input.toDate) {
        throw fail("Half-day leave must be a single day", "BAD_USER_INPUT");
      }
      const calendarEmployee = await ctx.prisma.employee.findUnique({
        where: { id: employeeId },
        select: { leaveCalendarGroup: true },
      });
      if (!calendarEmployee) throw fail("Employee profile not found", "NOT_FOUND");
      const holidays = await ctx.prisma.leaveCalendarDay.findMany({
        where: {
          group: calendarEmployee.leaveCalendarGroup,
          date: { gte: from, lte: to },
        },
        select: { date: true },
      });
      const nonWorkingDates = new Set<number>(holidays.map(({ date }) => date.getTime()));
      const days = countLeaveDays(from, to, input.halfDay, nonWorkingDates);
      if (days <= 0) throw fail("Selected dates contain no working days", "BAD_USER_INPUT");
      const year = from.getUTCFullYear();

      const row = await ctx.prisma.$transaction(async (tx) => {
        await ensureYearIfEmpty(tx, employeeId, year, user.id);
        const type = await tx.leaveType.findUnique({ where: { id: input.leaveTypeId } });
        if (!type || !type.isActive) throw fail("Invalid leave type", "BAD_USER_INPUT");
        const applicant = await tx.employee.findUnique({ where: { id: employeeId }, select: { gender: true } });
        if (type.applicableGender && applicant?.gender !== type.applicableGender) {
          throw fail("This leave type is not available for you", "BAD_USER_INPUT");
        }
        if (input.halfDay && !type.allowHalfDay) {
          throw fail("Half-day leave is not allowed for this leave type", "BAD_USER_INPUT");
        }
        if (type.maxConsecutiveDays != null && days > type.maxConsecutiveDays) {
          throw fail("Leave exceeds the maximum consecutive days for this leave type", "BAD_USER_INPUT");
        }
        const noticeDays = daysUntil(from, today);
        // past dates (emergency leave) are governed by the backdated limit below, not by notice
        if (noticeDays >= 0 && noticeDays < type.minNoticeDays) {
          throw fail(`This leave type requires ${type.minNoticeDays} day(s) notice`, "BAD_USER_INPUT");
        }
        if (
          type.backdatedLimitDays != null &&
          daysUntil(today, from) > type.backdatedLimitDays
        ) {
          throw fail("This leave request is outside the backdated leave limit", "BAD_USER_INPUT");
        }

        // no-op update takes a row lock until commit, so concurrent applies are serialized
        const key = { employeeId_leaveTypeId_year: { employeeId, leaveTypeId: type.id, year } };
        const balance = await tx.leaveBalance
          .update({ where: key, data: { used: { increment: 0 } } })
          .catch((e: { code?: string }) => {
            if (e.code === "P2025") throw fail("No balance allocated for this leave type", "BAD_USER_INPUT");
            throw e;
          });

        const overlappingRequests = await tx.leaveRequest.findMany({
          where: { employeeId, status: { in: ["PENDING", "APPROVED"] }, fromDate: { lte: to }, toDate: { gte: from } },
          select: { fromDate: true, toDate: true, halfDay: true },
        });
        const requestSpan = { fromDate: from, toDate: to, halfDay: input.halfDay ?? null };
        if (overlappingRequests.some((request) => leaveOverlaps(requestSpan, request, nonWorkingDates))) {
          throw fail("You already have leave in this period", "BAD_USER_INPUT");
        }

        const pending = await pendingDays(tx, employeeId, type.id, year);
        const figures = {
          allocated: Number(balance.allocated),
          carriedOver: Number(balance.carriedOver),
          used: Number(balance.used),
          pending,
        };
        const available = availableDays(figures, type.accrual, year, new Date());
        if (!type.isUnlimited && days > available) {
          throw fail(`Insufficient balance: ${available} day(s) available`, "BAD_USER_INPUT");
        }

        const created = await tx.leaveRequest.create({
          data: {
            employeeId,
            leaveTypeId: type.id,
            fromDate: from,
            toDate: to,
            halfDay: input.halfDay ?? null,
            days,
            reason: input.reason,
          },
          include: requestInclude,
        });
        await writeAudit(tx, user.id, {
          action: "leave.apply",
          entity: "LeaveRequest",
          entityId: created.id,
          changes: { leaveTypeId: type.id, from: input.fromDate, to: input.toDate, days },
        });
        await notify(tx, {
          recipientIds: await reviewerNotificationRecipients(tx, employeeId),
          actorEmployeeId: employeeId,
          type: "LEAVE_REQUESTED",
          title: "Leave request submitted",
          body: `Leave requested from ${input.fromDate} to ${input.toDate}.`,
          entity: "LeaveRequest",
          entityId: created.id,
          link: "/me/leave",
        });
        return created;
      });
      return toRequestDTO(row);
    },

    cancelLeave: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      const user = requireAuth(ctx);
      const { id, reason } = parseInput(cancelArgs, args);
      const employeeId = await requireViewerEmployeeId(ctx);
      const tz = (await ctx.prisma.company.findFirst({ select: { timezone: true } }))?.timezone ?? DEFAULT_TZ;
      const today = companyDate(new Date(), tz);

      const row = await ctx.prisma.$transaction(async (tx) => {
        const req = await tx.leaveRequest.findUnique({ where: { id } });
        if (!req || req.employeeId !== employeeId) throw fail("Leave request not found", "NOT_FOUND");

        const cancellable =
          req.status === "PENDING" || (req.status === "APPROVED" && req.fromDate > today);
        if (!cancellable) throw fail("This request can no longer be cancelled", "BAD_USER_INPUT");

        // guarded status flip so a concurrent review/cancel can't double-apply
        const flipped = await tx.leaveRequest.updateMany({
          where: { id, status: req.status },
          data: { status: "CANCELLED", cancelledAt: new Date(), cancelReason: reason ?? null },
        });
        if (flipped.count !== 1) throw fail("This request can no longer be cancelled", "BAD_USER_INPUT");

        if (req.status === "APPROVED") {
          await tx.leaveBalance.update({
            where: {
              employeeId_leaveTypeId_year: {
                employeeId,
                leaveTypeId: req.leaveTypeId,
                year: req.fromDate.getUTCFullYear(),
              },
            },
            data: { used: { decrement: req.days } },
          });
          // remove only the ON_LEAVE rows we created, never rows that have sessions
          await tx.attendance.deleteMany({
            where: {
              employeeId,
              status: "ON_LEAVE",
              date: { gte: req.fromDate, lte: req.toDate },
              sessions: { none: {} },
            },
          });
        }
        await writeAudit(tx, user.id, {
          action: "leave.cancel",
          entity: "LeaveRequest",
          entityId: id,
          changes: { previousStatus: req.status },
        });
        await notify(tx, {
          recipientIds: await reviewerNotificationRecipients(tx, employeeId),
          actorEmployeeId: employeeId,
          type: "LEAVE_CANCELLED",
          title: "Leave request cancelled",
          body: `A leave request for ${req.fromDate.toISOString().slice(0, 10)} was cancelled.`,
          entity: "LeaveRequest",
          entityId: id,
          link: "/me/leave",
        });
        return tx.leaveRequest.findUniqueOrThrow({ where: { id }, include: requestInclude });
      });
      return toRequestDTO(row);
    },

    reviewLeave: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      const user = requireAuth(ctx);
      const { id, decision, approve, note } = parseInput(reviewArgs, args);
      if (decision == null && approve == null) {
        throw fail("Provide a leave decision", "BAD_USER_INPUT");
      }
      if (decision != null && approve != null && (decision === "APPROVE") !== approve) {
        throw fail("Conflicting leave decisions", "BAD_USER_INPUT");
      }
      const shouldApprove = decision != null ? decision === "APPROVE" : approve === true;
      const reviewerId = await requireViewerEmployeeId(ctx);
      const privileged = PRIVILEGED.includes(user.role);

      const row = await ctx.prisma.$transaction(async (tx) => {
        const req = await tx.leaveRequest.findUnique({
          where: { id },
          include: {
            employee: { select: { managerId: true, leaveCalendarGroup: true } },
            reviewedBy: { select: { user: { select: { role: true } } } },
          },
        });
        if (!req) throw fail("Leave request not found", "NOT_FOUND");
        if (req.employeeId === reviewerId) throw fail("You cannot review your own request", "FORBIDDEN");
        if (!privileged && req.employee.managerId !== reviewerId) throw fail("Forbidden", "FORBIDDEN");
        const isManagerRejection = req.status === "REJECTED" && req.reviewedBy?.user.role === "MANAGER";
        if (req.status !== "PENDING" && !(privileged && isManagerRejection)) {
          throw fail("Request is not available for review", "BAD_USER_INPUT");
        }

        // Guard against concurrent reviews while allowing HR to override a manager rejection.
        const flipped = await tx.leaveRequest.updateMany({
          where: { id, status: req.status, reviewedById: req.reviewedById },
          data: {
            status: shouldApprove ? "APPROVED" : "REJECTED",
            reviewedById: reviewerId,
            reviewNote: note ?? null,
            reviewedAt: new Date(),
          },
        });
        if (flipped.count !== 1) throw fail("Request is no longer available for review", "BAD_USER_INPUT");

        if (shouldApprove) {
          await tx.leaveBalance.update({
            where: {
              employeeId_leaveTypeId_year: {
                employeeId: req.employeeId,
                leaveTypeId: req.leaveTypeId,
                year: req.fromDate.getUTCFullYear(),
              },
            },
            data: { used: { increment: req.days } },
          });
          // half-day leave keeps its attendance row free for clock-in
          if (!req.halfDay) {
            const holidays = await tx.leaveCalendarDay.findMany({
              where: {
                group: req.employee.leaveCalendarGroup,
                date: { gte: req.fromDate, lte: req.toDate },
              },
              select: { date: true },
            });
            const nonWorkingDates = new Set<number>(holidays.map(({ date }) => date.getTime()));
            for (const date of weekdaysBetween(req.fromDate, req.toDate, nonWorkingDates)) {
              await tx.attendance.upsert({
                where: { employeeId_date: { employeeId: req.employeeId, date } },
                create: { employeeId: req.employeeId, date, status: "ON_LEAVE" },
                update: {}, // never overwrite an existing row
              });
            }
          }
        }
        await writeAudit(tx, user.id, {
          action: shouldApprove ? "leave.approve" : "leave.reject",
          entity: "LeaveRequest",
          entityId: id,
          changes: { previousStatus: req.status, note: note ?? null },
        });
        if (shouldApprove) await publishNotificationRefresh(tx, [req.employeeId]);
        else await notify(tx, {
          recipientIds: [req.employeeId],
          actorEmployeeId: reviewerId,
          type: "LEAVE_REJECTED",
          title: "Leave request rejected",
          body: `Your leave request for ${req.fromDate.toISOString().slice(0, 10)} to ${req.toDate.toISOString().slice(0, 10)} was rejected.${note ? ` Note: ${note}` : ""}`,
          entity: "LeaveRequest",
          entityId: id,
          link: "/me/leave",
        });
        return tx.leaveRequest.findUniqueOrThrow({ where: { id }, include: requestInclude });
      });
      return toRequestDTO(row);
    },

    adjustLeaveBalance: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      const user = requireAuth(ctx);
      if (!PRIVILEGED.includes(user.role)) throw fail("Forbidden", "FORBIDDEN");
      const { input } = parseInput(adjustBalanceArgs, args);
      const row = await ctx.prisma.$transaction(async (tx) => {
        const key = {
          employeeId_leaveTypeId_year: {
            employeeId: input.employeeId,
            leaveTypeId: input.leaveTypeId,
            year: input.year,
          },
        };
        const locked = await tx.leaveBalance.update({
          where: key,
          data: { allocated: { increment: 0 } },
        }).catch((error: { code?: string }) => {
          if (error.code === "P2025") throw fail("No balance allocated for this employee and leave type", "NOT_FOUND");
          throw error;
        });
        const newAllocated = Number(locked.allocated) + input.days;
        if (newAllocated < 0) throw fail("Balance adjustment cannot make the allocation negative", "BAD_USER_INPUT");

        const updated = await tx.leaveBalance.update({
          where: key,
          data: { allocated: { increment: input.days } },
          include: { leaveType: true },
        });
        await writeAudit(tx, user.id, {
          action: "leave_balance.adjust",
          entity: "LeaveBalance",
          entityId: updated.id,
          changes: { employeeId: input.employeeId, leaveTypeId: input.leaveTypeId, year: input.year, days: input.days, reason: input.reason },
        });
        return updated;
      });
      const pending = await pendingDays(ctx.prisma, input.employeeId, input.leaveTypeId, input.year);
      const allocated = Number(row.allocated);
      const carriedOver = Number(row.carriedOver);
      const used = Number(row.used);
      const accrued = accruedSoFar(allocated, row.leaveType.accrual, input.year, new Date());
      return {
        id: row.id,
        leaveType: toTypeDTO(row.leaveType),
        year: row.year,
        annualQuota: Number(row.leaveType.annualQuota),
        accruedSoFar: accrued,
        allocated,
        carriedOver,
        used,
        pending,
        available: availableDays(
          { allocated, carriedOver, used, pending },
          row.leaveType.accrual,
          input.year,
          new Date(),
        ),
      };
    },
  },
};