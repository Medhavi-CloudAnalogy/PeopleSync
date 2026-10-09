import { z } from "zod";
import { GraphQLError } from "graphql";
import type { Prisma, Role } from "@prisma/client";
import type { GraphQLContext } from "../../context";
import { requireAuth } from "../../../utils/guards";
import { parseInput, pageInput } from "../../../utils/validation";
import { writeAudit } from "../../../utils/audit";
import { companyDate, sumWorkMinutes, deriveStatus } from "../../../utils/attendance";

const PRIVILEGED: Role[] = ["SUPER_ADMIN", "ADMIN", "HR"];
const DEFAULT_TZ = "Asia/Kolkata";

const fail = (message: string, code: "BAD_USER_INPUT" | "FORBIDDEN") =>
  new GraphQLError(message, { extensions: { code } });

const dateStr = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD");
const clockInArgs = z.object({ remote: z.boolean().nullish() });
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
  employee: { select: { id: true, employeeCode: true, firstName: true, lastName: true } },
} satisfies Prisma.AttendanceInclude;

type AttendanceRow = Prisma.AttendanceGetPayload<{ include: typeof attendanceInclude }>;

// Dates leave the API as strings (same convention as joinedAt etc.)
function toDTO(a: AttendanceRow) {
  const open = a.sessions.find((s) => !s.clockOut);
  return {
    id: a.id,
    date: a.date.toISOString().slice(0, 10),
    status: a.status,
    workMinutes: a.workMinutes,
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
      const date = companyDate(new Date(), await companyTimezone(ctx));
      const row = await ctx.prisma.attendance.findUnique({
        where: { employeeId_date: { employeeId, date } },
        include: attendanceInclude,
      });
      return row ? toDTO(row) : null;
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

      return { items: rows.map(toDTO), total, page, pageSize };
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
      const date = companyDate(now, await companyTimezone(ctx));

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
        return toDTO(row);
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

      return toDTO(row);
    },
  },
};