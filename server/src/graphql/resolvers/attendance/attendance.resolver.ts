import { z } from "zod";
import { GraphQLError } from "graphql";
import type { Prisma, Role } from "@prisma/client";
import type { GraphQLContext } from "../../context";
import { requireAuth } from "../../../utils/guards";
import { parseInput, pageInput } from "../../../utils/validation";
import { writeAudit } from "../../../utils/audit";
import { companyDate, sumWorkMinutes, deriveStatus } from "../../../utils/attendance";
import { arrival, isWeeklyOff, sessionMetrics, statsRange } from "../../../utils/attendanceMetrics";

const PRIVILEGED: Role[] = ["SUPER_ADMIN", "ADMIN", "HR"];
const DEFAULT_TZ = "Asia/Kolkata";
const DAY_MS = 86_400_000;

const fail = (message: string, code: "BAD_USER_INPUT" | "FORBIDDEN") =>
  new GraphQLError(message, { extensions: { code } });

const dateStr = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD");
const clockInArgs = z.object({ remote: z.boolean().nullish() });
const logArgs = z.object({ from: dateStr, to: dateStr });
const statsArgs = z.object({
  period: z.enum(["LAST_WEEK", "LAST_MONTH", "LAST_30_DAYS", "THIS_MONTH", "CUSTOM_RANGE"]),
  from: dateStr.nullish(),
  to: dateStr.nullish(),
});
const listFilters = z.object({
  from: dateStr.nullish(),
  to: dateStr.nullish(),
  employeeId: z.string().min(1).max(50).nullish(),
  status: z
    .enum(["PRESENT", "HALF_DAY", "ABSENT", "ON_LEAVE", "HOLIDAY", "WEEKEND"])
    .nullish(),
});

const attendanceInclude = {
  sessions: { orderBy: { clockIn: "asc" } },
  shift: true,
  employee: { select: { id: true, employeeCode: true, firstName: true, lastName: true } },
} satisfies Prisma.AttendanceInclude;

type AttendanceRow = Prisma.AttendanceGetPayload<{ include: typeof attendanceInclude }>;

// Dates leave the API as strings (same convention as joinedAt etc.)
function toDTO(a: AttendanceRow, timeZone: string) {
  const open = a.sessions.find((s) => !s.clockOut);
  return {
    id: a.id,
    date: a.date.toISOString().slice(0, 10),
    status: a.status,
    workMinutes: a.workMinutes,
    ...sessionMetrics(a.sessions),
    arrival: arrival(a.date, a.sessions, a.shift, timeZone),
    shift: a.shift,
    openSince: open ? open.clockIn.toISOString() : null,
    sessions: a.sessions.map((s) => ({
      id: s.id,
      clockIn: s.clockIn.toISOString(),
      clockOut: s.clockOut ? s.clockOut.toISOString() : null,
      source: s.source,
    })),
    employee: a.employee,
  };
}

function parseDate(value: string) {
  const date = new Date(`${value}T00:00:00.000Z`);
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    throw fail("Use a valid calendar date in YYYY-MM-DD format", "BAD_USER_INPUT");
  }
  return date;
}

function statBlock(rows: AttendanceRow[], timeZone: string) {
  const worked = rows.filter((row) => row.sessions.length > 0 && !isWeeklyOff(row.date));
  if (worked.length === 0) return { avgMinutesPerDay: 0, onTimePercent: 0 };

  const minutes = worked.reduce(
    (total, row) => total + sessionMetrics(row.sessions).effectiveMinutes,
    0,
  );
  const onTime = worked.filter(
    (row) => arrival(row.date, row.sessions, row.shift, timeZone)?.onTime,
  ).length;
  return {
    avgMinutesPerDay: Math.round(minutes / worked.length),
    onTimePercent: Math.round((onTime / worked.length) * 100),
  };
}

async function requireViewerEmployeeId(ctx: GraphQLContext) {
  const id = await ctx.getViewerEmployeeId();
  if (!id) throw fail("No employee profile is linked to this account", "FORBIDDEN");
  return id;
}

async function companyTimezone(ctx: GraphQLContext) {
  const c = await ctx.prisma.company.findFirst({ select: { timezone: true } });
  return c?.timezone ?? DEFAULT_TZ;
}

export const attendanceResolvers = {
  Query: {
    myAttendanceToday: async (_: unknown, __: unknown, ctx: GraphQLContext) => {
      requireAuth(ctx);
      const employeeId = await ctx.getViewerEmployeeId();
      if (!employeeId) return null;
      const timeZone = await companyTimezone(ctx);
      const date = companyDate(new Date(), timeZone);
      // A session left open from an earlier day must stay closable, otherwise the user is stuck.
      const openSession = await ctx.prisma.attendanceSession.findFirst({
        where: { employeeId, clockOut: null },
        select: { attendanceId: true },
      });
      const row = openSession
        ? await ctx.prisma.attendance.findUnique({
            where: { id: openSession.attendanceId },
            include: attendanceInclude,
          })
        : await ctx.prisma.attendance.findUnique({
            where: { employeeId_date: { employeeId, date } },
            include: attendanceInclude,
          });
      return row ? toDTO(row, timeZone) : null;
    },

    employeeClockStatus: async (_: unknown, args: { employeeId: string }, ctx: GraphQLContext) => {
      requireAuth(ctx);
      const timeZone = await companyTimezone(ctx);
      const date = companyDate(new Date(), timeZone);
      const openSession = await ctx.prisma.attendanceSession.findFirst({
        where: { employeeId: args.employeeId, clockOut: null },
        select: { attendanceId: true },
      });
      const row = openSession
        ? await ctx.prisma.attendance.findUnique({
            where: { id: openSession.attendanceId },
            select: { sessions: { select: { clockOut: true, source: true } } },
          })
        : await ctx.prisma.attendance.findUnique({
            where: { employeeId_date: { employeeId: args.employeeId, date } },
            select: { sessions: { select: { clockOut: true, source: true } } },
          });
      if (!row?.sessions.length) return "NOT_IN_YET" as const;

      const activeSession = row.sessions.find((session) => session.clockOut === null);
      if (activeSession) {
        return activeSession.source === "REMOTE_LOGIN" ? "REMOTE_CLOCKED_IN" as const : "CLOCKED_IN" as const;
      }
      return "CLOCKED_OUT" as const;
    },

    remoteToday: async (_: unknown, __: unknown, ctx: GraphQLContext) => {
      requireAuth(ctx);
      const date = companyDate(new Date(), await companyTimezone(ctx));
      const rows = await ctx.prisma.attendance.findMany({
        where: { date, sessions: { some: { source: "REMOTE_LOGIN" } } },
        select: {
          employee: { select: { id: true, employeeCode: true, firstName: true, lastName: true } },
        },
        orderBy: { employee: { firstName: "asc" } },
      });
      return rows.map((row) => row.employee);
    },

    attendance: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      const user = requireAuth(ctx);
      const { page, pageSize } = parseInput(pageInput, args);
      const f = parseInput(listFilters, args);

      const viewerId = await ctx.getViewerEmployeeId();
      const privileged = PRIVILEGED.includes(user.role);
      const where: Prisma.AttendanceWhereInput = {};

      if (f.employeeId) {
        if (!privileged && f.employeeId !== viewerId) {
          const target = await ctx.prisma.employee.findUnique({
            where: { id: f.employeeId },
            select: { managerId: true },
          });
          if (!viewerId || target?.managerId !== viewerId) {
            throw fail("You can only view your own or your reports' attendance", "FORBIDDEN");
          }
        }
        where.employeeId = f.employeeId;
      } else if (!privileged) {
        if (!viewerId) throw fail("No employee profile is linked to this account", "FORBIDDEN");
        if (user.role === "MANAGER") {
          where.OR = [{ employeeId: viewerId }, { employee: { managerId: viewerId } }];
        } else {
          where.employeeId = viewerId;
        }
      }

      if (f.from || f.to) {
        where.date = {
          ...(f.from && { gte: new Date(`${f.from}T00:00:00.000Z`) }),
          ...(f.to && { lte: new Date(`${f.to}T00:00:00.000Z`) }),
        };
      }
      if (f.status) where.status = f.status;

      const [rows, total] = await ctx.prisma.$transaction([
        ctx.prisma.attendance.findMany({
          where,
          include: attendanceInclude,
          orderBy: [{ date: "desc" }, { employeeId: "asc" }],
          skip: (page - 1) * pageSize,
          take: pageSize,
        }),
        ctx.prisma.attendance.count({ where }),
      ]);

      const timeZone = await companyTimezone(ctx);
      return { items: rows.map((row) => toDTO(row, timeZone)), total, page, pageSize };
    },

    myAttendanceLog: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      requireAuth(ctx);
      const employeeId = await requireViewerEmployeeId(ctx);
      const { from, to } = parseInput(logArgs, args);
      const start = parseDate(from);
      const end = parseDate(to);
      const span = (end.getTime() - start.getTime()) / DAY_MS;
      if (span < 0 || span > 92) throw fail("Range must be 0–92 days", "BAD_USER_INPUT");
      const timeZone = await companyTimezone(ctx);

      const [rows, leaves, regularizations] = await Promise.all([
        ctx.prisma.attendance.findMany({
          where: { employeeId, date: { gte: start, lte: end } },
          include: attendanceInclude,
        }),
        ctx.prisma.leaveRequest.findMany({
          where: {
            employeeId,
            status: "APPROVED",
            fromDate: { lte: end },
            toDate: { gte: start },
          },
          select: {
            fromDate: true,
            toDate: true,
            halfDay: true,
            leaveType: { select: { name: true } },
          },
        }),
        ctx.prisma.regularizationRequest.findMany({
          where: { employeeId, date: { gte: start, lte: end } },
          orderBy: { createdAt: "asc" },
          select: { date: true, status: true },
        }),
      ]);

      const attendanceByDate = new Map(
        rows.map((row) => [row.date.toISOString().slice(0, 10), row]),
      );
      const regularizationByDate = new Map(
        regularizations.map((request) => [
          request.date.toISOString().slice(0, 10),
          request.status,
        ]),
      );
      const days = [];
      for (let timestamp = end.getTime(); timestamp >= start.getTime(); timestamp -= DAY_MS) {
        const date = new Date(timestamp);
        const key = date.toISOString().slice(0, 10);
        const row = attendanceByDate.get(key);
        const leave = leaves.find(
          (request) => request.fromDate <= date && request.toDate >= date,
        );
        const kind =
          row?.sessions.length
            ? "WORKDAY"
            : row?.status === "ON_LEAVE" || leave
              ? "LEAVE"
              : isWeeklyOff(date)
                ? "WEEKLY_OFF"
                : row
                  ? "WORKDAY"
                  : "NO_RECORD";
        days.push({
          date: key,
          kind,
          attendance: row ? toDTO(row, timeZone) : null,
          leave: leave ? { leaveType: leave.leaveType.name, halfDay: leave.halfDay } : null,
          regularizationStatus: regularizationByDate.get(key) ?? null,
        });
      }
      return days;
    },

    attendanceStats: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      requireAuth(ctx);
      const viewerId = await requireViewerEmployeeId(ctx);
      const { period, from: fromDate, to: toDate } = parseInput(statsArgs, args);
      const timeZone = await companyTimezone(ctx);
      const today = companyDate(new Date(), timeZone);
      let from: Date;
      let to: Date;
      if (period === "CUSTOM_RANGE") {
        if (!fromDate || !toDate) {
          throw fail("Custom stats require both from and to dates", "BAD_USER_INPUT");
        }
        from = parseDate(fromDate);
        to = parseDate(toDate);
        const span = (to.getTime() - from.getTime()) / DAY_MS;
        if (span < 0 || span > 92 || to > today) {
          throw fail("Custom range must be 0–92 days and cannot include future dates", "BAD_USER_INPUT");
        }
      } else {
        ({ from, to } = statsRange(period, today));
      }

      const employee = await ctx.prisma.employee.findUniqueOrThrow({
        where: { id: viewerId },
        select: { managerId: true },
      });
      const team = await ctx.prisma.employee.findMany({
        where: { status: { not: "EXITED" }, managerId: employee.managerId ?? viewerId },
        select: { id: true },
      });
      const employeeIds = [...new Set([viewerId, ...team.map((member) => member.id)])];
      const rows = await ctx.prisma.attendance.findMany({
        where: { employeeId: { in: employeeIds }, date: { gte: from, lte: to } },
        include: attendanceInclude,
      });
      return {
        me: statBlock(rows.filter((row) => row.employeeId === viewerId), timeZone),
        team: statBlock(rows, timeZone),
      };
    },
  },

  Mutation: {
    clockIn: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      const user = requireAuth(ctx);
      const { remote } = parseInput(clockInArgs, args);
      const employeeId = await requireViewerEmployeeId(ctx);

      const emp = await ctx.prisma.employee.findUniqueOrThrow({
        where: { id: employeeId },
        select: { status: true, shiftId: true },
      });
      if (emp.status === "EXITED") throw fail("Exited employees cannot clock in", "FORBIDDEN");

      const open = await ctx.prisma.attendanceSession.findFirst({
        where: { employeeId, clockOut: null },
        select: { id: true },
      });
      if (open) throw fail("You are already clocked in", "BAD_USER_INPUT");

      const shift =
        (emp.shiftId && (await ctx.prisma.shift.findUnique({ where: { id: emp.shiftId } }))) ||
        (await ctx.prisma.shift.findFirst({ where: { isDefault: true } }));
      if (!shift) throw fail("No default shift is configured", "BAD_USER_INPUT");

      const now = new Date();
      const timeZone = await companyTimezone(ctx);
      const date = companyDate(now, timeZone);

      try {
        const row = await ctx.prisma.$transaction(async (tx) => {
          const attendance = await tx.attendance.upsert({
            where: { employeeId_date: { employeeId, date } },
            create: { employeeId, date, shiftId: shift.id, status: "PRESENT" },
            update: { status: "PRESENT" }, // an open session counts as present
          });
          await tx.attendanceSession.create({
            data: {
              attendanceId: attendance.id,
              employeeId,
              clockIn: now,
              source: remote ? "REMOTE_LOGIN" : "WEB",
              ip: ctx.ip,
              userAgent: ctx.userAgent,
            },
          });
          await writeAudit(tx, user.id, {
            action: "attendance.clock_in",
            entity: "Attendance",
            entityId: attendance.id,
            changes: { clockIn: now.toISOString(), remote: remote ?? false },
          });
          return tx.attendance.findUniqueOrThrow({
            where: { id: attendance.id },
            include: attendanceInclude,
          });
        });
        return toDTO(row, timeZone);
      } catch (e) {
        // the partial unique index caught a double-click race
        if ((e as { code?: string }).code === "P2002") {
          throw fail("You are already clocked in", "BAD_USER_INPUT");
        }
        throw e;
      }
    },

    clockOut: async (_: unknown, __: unknown, ctx: GraphQLContext) => {
      const user = requireAuth(ctx);
      const employeeId = await requireViewerEmployeeId(ctx);
      const now = new Date();
      const timeZone = await companyTimezone(ctx);

      const row = await ctx.prisma.$transaction(async (tx) => {
        const open = await tx.attendanceSession.findFirst({
          where: { employeeId, clockOut: null },
          include: { attendance: { include: { shift: true } } },
        });
        if (!open) throw fail("You are not clocked in", "BAD_USER_INPUT");

        // guarded update: a concurrent clock-out cannot close it twice
        const closed = await tx.attendanceSession.updateMany({
          where: { id: open.id, clockOut: null },
          data: { clockOut: now },
        });
        if (closed.count !== 1) throw fail("You are not clocked in", "BAD_USER_INPUT");

        const shift =
          open.attendance.shift ?? (await tx.shift.findFirst({ where: { isDefault: true } }));
        if (!shift) throw fail("No default shift is configured", "BAD_USER_INPUT");

        const sessions = await tx.attendanceSession.findMany({
          where: { attendanceId: open.attendanceId },
          select: { clockIn: true, clockOut: true },
        });
        const workMinutes = sumWorkMinutes(sessions);
        const status = deriveStatus(workMinutes, shift, false);

        await tx.attendance.update({
          where: { id: open.attendanceId },
          data: { workMinutes, status },
        });
        await writeAudit(tx, user.id, {
          action: "attendance.clock_out",
          entity: "Attendance",
          entityId: open.attendanceId,
          changes: { clockOut: now.toISOString(), workMinutes, status },
        });
        return tx.attendance.findUniqueOrThrow({
          where: { id: open.attendanceId },
          include: attendanceInclude,
        });
      });

      return toDTO(row, timeZone);
    },
  },
};