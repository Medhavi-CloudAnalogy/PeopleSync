import { z } from "zod";
import { GraphQLError } from "graphql";
import type { Prisma, Role } from "@prisma/client";
import type { GraphQLContext } from "../../context";
import { requireAuth } from "../../../utils/guards";
import { parseInput, pageInput } from "../../../utils/validation";
import { writeAudit } from "../../../utils/audit";
import { companyDate } from "../../../utils/attendance";
import { countLeaveDays, parseDate, weekdaysBetween } from "../../../utils/leave";
import { countPendingApprovals } from "../../../utils/approvals";

const PRIVILEGED: Role[] = ["SUPER_ADMIN", "ADMIN", "HR"];
const DEFAULT_TZ = "Asia/Kolkata";

const fail = (message: string, code: "BAD_USER_INPUT" | "FORBIDDEN" | "NOT_FOUND") =>
  new GraphQLError(message, { extensions: { code } });

const dateStr = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD");
const leaveStatus = z.enum(["PENDING", "APPROVED", "REJECTED", "CANCELLED"]);

const typeBody = z.object({
  name: z.string().trim().min(2).max(60),
  code: z.string().trim().min(1).max(10).toUpperCase(),
  annualQuota: z.number().min(0).max(365),
  isPaid: z.boolean().nullish(),
  carryForward: z.boolean().nullish(),
  maxCarryForward: z.number().min(0).max(365).nullish(),
});
const createTypeArgs = z.object({ input: typeBody });
const updateTypeArgs = z.object({ id: z.string().min(1).max(50), input: typeBody });
const activeArgs = z.object({ id: z.string().min(1).max(50), isActive: z.boolean() });
const yearArgs = z.object({ year: z.number().int().min(2000).max(2100).nullish() });
const allocateArgs = z.object({ year: z.number().int().min(2000).max(2100) });
const statusFilter = z.object({ status: leaveStatus.nullish() });
const calendarArgs = z.object({ from: dateStr, to: dateStr });
const idArgs = z.object({ id: z.string().min(1).max(50) });
const reviewArgs = z.object({
  id: z.string().min(1).max(50),
  approve: z.boolean(),
  note: z.string().trim().max(500).nullish(),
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
  employee: empRef,
  reviewedBy: empRef,
} satisfies Prisma.LeaveRequestInclude;

type RequestRow = Prisma.LeaveRequestGetPayload<{ include: typeof requestInclude }>;
type Db = Prisma.TransactionClient;

const toTypeDTO = (t: Prisma.LeaveTypeGetPayload<object>) => ({
  ...t,
  annualQuota: Number(t.annualQuota),
  maxCarryForward: t.maxCarryForward == null ? null : Number(t.maxCarryForward),
});

const toRequestDTO = (r: RequestRow, hideReason = false) => ({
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
  employee: r.employee,
  reviewedBy: r.reviewedBy,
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

async function requestPage(
  ctx: GraphQLContext,
  where: Prisma.LeaveRequestWhereInput,
  args: unknown,
) {
  const { page, pageSize } = parseInput(pageInput, args);
  const [rows, total] = await ctx.prisma.$transaction([
    ctx.prisma.leaveRequest.findMany({
      where,
      include: requestInclude,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    ctx.prisma.leaveRequest.count({ where }),
  ]);
  return { items: rows.map((r) => toRequestDTO(r)), total, page, pageSize };
}

export const leaveResolvers = {
  Query: {
    leaveTypes: async (_: unknown, __: unknown, ctx: GraphQLContext) => {
      requireAuth(ctx);
      const rows = await ctx.prisma.leaveType.findMany({ orderBy: { name: "asc" } });
      return rows.map(toTypeDTO);
    },

    myLeaveBalances: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      requireAuth(ctx);
      const employeeId = await requireViewerEmployeeId(ctx);
      const year = parseInput(yearArgs, args).year ?? new Date().getUTCFullYear();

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
        const allocated = Number(b.allocated);
        const carriedOver = Number(b.carriedOver);
        const used = Number(b.used);
        const pend = pendingMap.get(b.leaveTypeId) ?? 0;
        return {
          id: b.id,
          year: b.year,
          leaveType: toTypeDTO(b.leaveType),
          allocated,
          carriedOver,
          used,
          pending: pend,
          available: allocated + carriedOver - used - pend,
        };
      });
    },

    myLeaveRequests: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      requireAuth(ctx);
      const employeeId = await requireViewerEmployeeId(ctx);
      const { status } = parseInput(statusFilter, args);
      return requestPage(ctx, { employeeId, ...(status && { status }) }, args);
    },

    leaveQueue: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      const user = requireAuth(ctx);
      const { status } = parseInput(statusFilter, args);
      const where: Prisma.LeaveRequestWhereInput = { status: status ?? "PENDING" };
      if (!PRIVILEGED.includes(user.role)) {
        where.employee = { managerId: await requireViewerEmployeeId(ctx) }; // direct reports only
      }
      return requestPage(ctx, where, args);
    },

    leaveCalendar: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      const user = requireAuth(ctx);
      const { from, to } = parseInput(calendarArgs, args);
      const viewerId = await ctx.getViewerEmployeeId();
      const privileged = PRIVILEGED.includes(user.role);

      const rows = await ctx.prisma.leaveRequest.findMany({
        where: { status: "APPROVED", fromDate: { lte: parseDate(to) }, toDate: { gte: parseDate(from) } },
        include: requestInclude,
        orderBy: { fromDate: "asc" },
      });
      // reasons are private: only HR and the owner see them
      return rows.map((r) => toRequestDTO(r, !(privileged || r.employeeId === viewerId)));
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
              carryForward: input.carryForward ?? false,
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
              name: input.name,
              code: input.code,
              annualQuota: input.annualQuota,
              ...(input.isPaid != null && { isPaid: input.isPaid }),
              ...(input.carryForward != null && { carryForward: input.carryForward }),
              ...(input.maxCarryForward !== undefined && { maxCarryForward: input.maxCarryForward }),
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
        const [types, employees, prev] = await Promise.all([
          tx.leaveType.findMany({ where: { isActive: true } }),
          tx.employee.findMany({ where: { status: "ACTIVE" }, select: { id: true } }),
          tx.leaveBalance.findMany({ where: { year: year - 1 } }),
        ]);
        const prevMap = new Map(prev.map((b) => [`${b.employeeId}:${b.leaveTypeId}`, b]));

        const data = employees.flatMap((e) =>
          types.map((t) => {
            const p = prevMap.get(`${e.id}:${t.id}`);
            let carriedOver = 0;
            if (t.carryForward && p) {
              const left = Number(p.allocated) + Number(p.carriedOver) - Number(p.used);
              const cap = t.maxCarryForward == null ? left : Math.min(left, Number(t.maxCarryForward));
              carriedOver = Math.max(0, cap);
            }
            return { employeeId: e.id, leaveTypeId: t.id, year, allocated: t.annualQuota, carriedOver };
          }),
        );
        const res = await tx.leaveBalance.createMany({ data, skipDuplicates: true });
        await writeAudit(tx, user.id, {
          action: "leave_balance.allocate",
          entity: "LeaveBalance",
          entityId: String(year),
          changes: { year, created: res.count },
        });
        return res.count;
      });
    },

    applyLeave: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      const user = requireAuth(ctx);
      const { input } = parseInput(applyArgs, args);
      const employeeId = await requireViewerEmployeeId(ctx);

      const from = parseDate(input.fromDate);
      const to = parseDate(input.toDate);
      if (to < from) throw fail("End date is before start date", "BAD_USER_INPUT");
      if (from.getUTCFullYear() !== to.getUTCFullYear()) {
        throw fail("Split leave that spans two years into separate requests", "BAD_USER_INPUT");
      }
      if (input.halfDay && input.fromDate !== input.toDate) {
        throw fail("Half-day leave must be a single day", "BAD_USER_INPUT");
      }
      const days = countLeaveDays(from, to, input.halfDay);
      if (days <= 0) throw fail("Selected dates contain no working days", "BAD_USER_INPUT");
      const year = from.getUTCFullYear();

      const row = await ctx.prisma.$transaction(async (tx) => {
        const type = await tx.leaveType.findUnique({ where: { id: input.leaveTypeId } });
        if (!type || !type.isActive) throw fail("Invalid leave type", "BAD_USER_INPUT");

        // no-op update takes a row lock until commit, so concurrent applies are serialized
        const key = { employeeId_leaveTypeId_year: { employeeId, leaveTypeId: type.id, year } };
        const balance = await tx.leaveBalance
          .update({ where: key, data: { used: { increment: 0 } } })
          .catch((e: { code?: string }) => {
            if (e.code === "P2025") throw fail("No balance allocated for this leave type", "BAD_USER_INPUT");
            throw e;
          });

        const overlap = await tx.leaveRequest.findFirst({
          where: { employeeId, status: { in: ["PENDING", "APPROVED"] }, fromDate: { lte: to }, toDate: { gte: from } },
          select: { id: true },
        });
        if (overlap) throw fail("You already have leave in this period", "BAD_USER_INPUT");

        const available =
          Number(balance.allocated) + Number(balance.carriedOver) - Number(balance.used) -
          (await pendingDays(tx, employeeId, type.id, year));
        if (days > available) {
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
        return created;
      });
      return toRequestDTO(row);
    },

    cancelLeave: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      const user = requireAuth(ctx);
      const { id } = parseInput(idArgs, args);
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
          data: { status: "CANCELLED" },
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
        return tx.leaveRequest.findUniqueOrThrow({ where: { id }, include: requestInclude });
      });
      return toRequestDTO(row);
    },

    reviewLeave: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      const user = requireAuth(ctx);
      const { id, approve, note } = parseInput(reviewArgs, args);
      const reviewerId = await requireViewerEmployeeId(ctx);
      const privileged = PRIVILEGED.includes(user.role);

      const row = await ctx.prisma.$transaction(async (tx) => {
        const req = await tx.leaveRequest.findUnique({
          where: { id },
          include: { employee: { select: { managerId: true } } },
        });
        if (!req) throw fail("Leave request not found", "NOT_FOUND");
        if (req.employeeId === reviewerId) throw fail("You cannot review your own request", "FORBIDDEN");
        if (!privileged && req.employee.managerId !== reviewerId) throw fail("Forbidden", "FORBIDDEN");

        // guarded flip: only one reviewer can move it out of PENDING
        const flipped = await tx.leaveRequest.updateMany({
          where: { id, status: "PENDING" },
          data: {
            status: approve ? "APPROVED" : "REJECTED",
            reviewedById: reviewerId,
            reviewNote: note ?? null,
            reviewedAt: new Date(),
          },
        });
        if (flipped.count !== 1) throw fail("Request is not pending", "BAD_USER_INPUT");

        if (approve) {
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
            for (const date of weekdaysBetween(req.fromDate, req.toDate)) {
              await tx.attendance.upsert({
                where: { employeeId_date: { employeeId: req.employeeId, date } },
                create: { employeeId: req.employeeId, date, status: "ON_LEAVE" },
                update: {}, // never overwrite an existing row
              });
            }
          }
        }
        await writeAudit(tx, user.id, {
          action: approve ? "leave.approve" : "leave.reject",
          entity: "LeaveRequest",
          entityId: id,
          changes: { note: note ?? null },
        });
        return tx.leaveRequest.findUniqueOrThrow({ where: { id }, include: requestInclude });
      });
      return toRequestDTO(row);
    },
  },
};