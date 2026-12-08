import type { GraphQLContext } from "../../context";
import { requireAuth } from "../../../utils/guards";
import { companyDate } from "../../../utils/attendance";
import { nextOccurrence } from "../../../utils/dates";
import { countPendingApprovals } from "../../../utils/approvals";

const DAY = 24 * 60 * 60 * 1000;
const WINDOW_DAYS = 30;
const DEFAULT_TZ = "Asia/Kolkata";

export const dashboardResolvers = {
  Query: {
    dashboardStats: async (_: unknown, __: unknown, ctx: GraphQLContext) => {
      const user = requireAuth(ctx);

      const company = await ctx.prisma.company.findFirst({ select: { timezone: true } });
      const today = companyDate(new Date(), company?.timezone ?? DEFAULT_TZ);
      const windowEnd = today.getTime() + WINDOW_DAYS * DAY;
      const joinersSince = new Date(today.getTime() - 30 * DAY);

      const [
        activeCount,
        onNoticeCount,
        exitedCount,
        joiners,
        people,
        presentToday,
        onLeaveToday,
        pendingApprovals,
      ] = await Promise.all([
        ctx.prisma.employee.count({ where: { status: "ACTIVE" } }),
        ctx.prisma.employee.count({ where: { status: "ON_NOTICE" } }),
        ctx.prisma.employee.count({ where: { status: "EXITED" } }),
        ctx.prisma.employee.findMany({
          where: { status: { not: "EXITED" }, joinedAt: { gte: joinersSince } },
          orderBy: { joinedAt: "desc" },
          take: 20,
          select: {
            id: true, employeeCode: true, firstName: true, lastName: true, joinedAt: true,
            department: { select: { name: true } },
          },
        }),
        ctx.prisma.employee.findMany({
          where: { status: { not: "EXITED" } },
          select: { id: true, firstName: true, lastName: true, dateOfBirth: true, joinedAt: true },
        }),
        ctx.prisma.attendance.count({
          where: { date: today, status: { in: ["PRESENT", "HALF_DAY"] } },
        }),
        ctx.prisma.leaveRequest.count({
          where: { status: "APPROVED", fromDate: { lte: today }, toDate: { gte: today } },
        }),
        countPendingApprovals(ctx, user.role),
      ]);

      // Small headcount, so month/day maths in JS is simpler than raw SQL.
      const upcomingBirthdays = people
        .flatMap((e) => {
          if (!e.dateOfBirth) return [];
          const next = nextOccurrence(e.dateOfBirth.getUTCMonth(), e.dateOfBirth.getUTCDate(), today);
          if (next.getTime() > windowEnd) return [];
          return [{ id: e.id, name: `${e.firstName} ${e.lastName}`, month: next.getUTCMonth() + 1, day: next.getUTCDate(), next }];
        })
        .sort((a, b) => a.next.getTime() - b.next.getTime())
        .slice(0, 20)
        .map(({ next: _n, ...rest }) => rest);

      const upcomingAnniversaries = people
        .flatMap((e) => {
          const next = nextOccurrence(e.joinedAt.getUTCMonth(), e.joinedAt.getUTCDate(), today);
          const years = next.getUTCFullYear() - e.joinedAt.getUTCFullYear();
          if (years < 1 || next.getTime() > windowEnd) return []; // under a year = new joiner, not an anniversary
          return [{ id: e.id, name: `${e.firstName} ${e.lastName}`, years, month: next.getUTCMonth() + 1, day: next.getUTCDate(), next }];
        })
        .sort((a, b) => a.next.getTime() - b.next.getTime())
        .slice(0, 20)
        .map(({ next: _n, ...rest }) => rest);

      return {
        today: today.toISOString().slice(0, 10),
        totalEmployees: activeCount + onNoticeCount,
        activeEmployees: activeCount,
        onNoticeEmployees: onNoticeCount,
        exitedEmployees: exitedCount,
        presentToday,
        onLeaveToday,
        pendingApprovals,
        newJoiners: joiners.map((e) => ({
          id: e.id,
          employeeCode: e.employeeCode,
          name: `${e.firstName} ${e.lastName}`,
          department: e.department.name,
          joinedAt: e.joinedAt.toISOString().slice(0, 10),
        })),
        upcomingBirthdays,
        upcomingAnniversaries,
      };
    },
  },
};