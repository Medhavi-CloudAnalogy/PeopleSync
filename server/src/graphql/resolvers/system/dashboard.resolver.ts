import type { GraphQLContext } from "../../context";
import { requireAuth } from "../../../utils/guards";

const DAY = 24 * 60 * 60 * 1000;

export const dashboardResolvers = {
  Query: {
    dashboardStats: async (_: unknown, __: unknown, ctx: GraphQLContext) => {
      requireAuth(ctx);

      const now = new Date();
      const thirtyDaysAgo = new Date(now.getTime() - 30 * DAY);

      const [activeCount, onNoticeCount, exitedCount, joiners, withDob] = await Promise.all([
        ctx.prisma.employee.count({ where: { status: "ACTIVE" } }),
        ctx.prisma.employee.count({ where: { status: "ON_NOTICE" } }),
        ctx.prisma.employee.count({ where: { status: "EXITED" } }),
        ctx.prisma.employee.findMany({
          where: { status: { not: "EXITED" }, joinedAt: { gte: thirtyDaysAgo } },
          orderBy: { joinedAt: "desc" },
          take: 20,
          select: {
            id: true,
            employeeCode: true,
            firstName: true,
            lastName: true,
            joinedAt: true,
            department: { select: { name: true } },
          },
        }),
        ctx.prisma.employee.findMany({
          where: { status: { not: "EXITED" }, dateOfBirth: { not: null } },
          select: { id: true, firstName: true, lastName: true, dateOfBirth: true },
        }),
      ]);

      // Next occurrence of each birthday, within the next 30 days. Done in JS rather than
      // raw SQL month/day extraction, since the employee count here is small.
      const upcomingBirthdays = withDob
        .map((e) => {
          const dob = e.dateOfBirth!;
          const month = dob.getUTCMonth();
          const day = dob.getUTCDate();
          let next = new Date(now.getFullYear(), month, day);
          if (next.getTime() < now.setHours(0, 0, 0, 0)) {
            next = new Date(now.getFullYear() + 1, month, day);
          }
          return { id: e.id, name: `${e.firstName} ${e.lastName}`, month: month + 1, day, next };
        })
        .filter((e) => e.next.getTime() - now.getTime() <= 30 * DAY)
        .sort((a, b) => a.next.getTime() - b.next.getTime())
        .slice(0, 20)
        .map(({ id, name, month, day }) => ({ id, name, month, day }));

      return {
        totalEmployees: activeCount + onNoticeCount,
        activeEmployees: activeCount,
        onNoticeEmployees: onNoticeCount,
        exitedEmployees: exitedCount,
        newJoiners: joiners.map((e) => ({
          id: e.id,
          employeeCode: e.employeeCode,
          name: `${e.firstName} ${e.lastName}`,
          department: e.department.name,
          joinedAt: e.joinedAt.toISOString().slice(0, 10),
        })),
        upcomingBirthdays,
      };
    },
  },
};