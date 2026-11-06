import { z } from "zod";
import { GraphQLError } from "graphql";
import type { Prisma, Role } from "@prisma/client";
import type { GraphQLContext } from "../../context";
import { requireAuth, requireRole } from "../../../utils/guards";
import { parseInput, pageInput } from "../../../utils/validation";
import { writeAudit } from "../../../utils/audit";
import { notify, publishNotificationRefresh, reviewerNotificationRecipients } from "../../../utils/notifications";
import { companyDate, sumWorkMinutes, deriveStatus } from "../../../utils/attendance";

const PRIVILEGED: Role[] = ["SUPER_ADMIN", "ADMIN", "HR"];
const DEFAULT_TZ = "Asia/Kolkata";
const MAX_DAYS_BACK = 30;
const MAX_SESSION_HOURS = 16;
const MAX_ENTRIES = 10;
const MONTHLY_LIMIT = 4;
const DAY_MS = 86_400_000;

const fail = (message: string, code: "BAD_USER_INPUT" | "FORBIDDEN" = "BAD_USER_INPUT") =>
  new GraphQLError(message, { extensions: { code } });

// 00:00 on the 1st of the current month in the company timezone, as an instant
function monthStart(now: Date, tz: string) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: tz, hourCycle: "h23",
      year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric",
    }).formatToParts(now).map((p) => [p.type, Number(p.value)]),
  );
  const offsetMs = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second)
    - Math.floor(now.getTime() / 1000) * 1000;
  return new Date(Date.UTC(parts.year, parts.month - 1, 1) - offsetMs);
}

async function balance(db: Prisma.TransactionClient, employeeId: string, now: Date) {
  const tz = await companyTimezone(db);
  const used = await db.regularizationRequest.count({
    where: {
      employeeId,
      status: { in: ["PENDING", "APPROVED"] },
      createdAt: { gte: monthStart(now, tz) },
    },
  });
  return { limit: MONTHLY_LIMIT, used, remaining: Math.max(0, MONTHLY_LIMIT - used) };
}

const id = z.string().min(1).max(50);
const statusFilter = z.object({
  status: z.enum(["PENDING", "APPROVED", "REJECTED", "CANCELLED"]).nullish(),
});
const requestArgs = z.object({
  input: z.object({
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD"),
    entries: z
      .array(z.object({ clockIn: z.iso.datetime({ offset: true }), clockOut: z.iso.datetime({ offset: true }) }))
      .min(1, "Add at least one log")
      .max(MAX_ENTRIES),
    reason: z.string().trim().min(5).max(500),
  }),
});
const idArgs = z.object({ id });
const reviewArgs = z.object({
  id,
  approve: z.boolean(),
  note: z.string().trim().min(3).max(500).nullish(),
});

const ref = { id: true, employeeCode: true, firstName: true, lastName: true } as const;
const include = {
  employee: { select: ref },
  reviewedBy: { select: ref },
} satisfies Prisma.RegularizationRequestInclude;
type Row = Prisma.RegularizationRequestGetPayload<{ include: typeof include }>;

type Entry = { clockIn: Date; clockOut: Date };

function entriesOf(r: Pick<Row, "entries" | "clockIn" | "clockOut">): Entry[] {
  const raw = Array.isArray(r.entries) ? (r.entries as { clockIn: string; clockOut: string }[]) : null;
  if (!raw?.length) return [{ clockIn: r.clockIn, clockOut: r.clockOut }];
  return raw.map((e) => ({ clockIn: new Date(e.clockIn), clockOut: new Date(e.clockOut) }));
}

function toDTO(r: Row) {
  return {
    id: r.id,
    date: r.date.toISOString().slice(0, 10),
    clockIn: r.clockIn.toISOString(),
    clockOut: r.clockOut.toISOString(),
    entries: entriesOf(r).map((e) => ({ clockIn: e.clockIn.toISOString(), clockOut: e.clockOut.toISOString() })),
    reason: r.reason,
    status: r.status,
    reviewNote: r.reviewNote,
    reviewedAt: r.reviewedAt ? r.reviewedAt.toISOString() : null,
    createdAt: r.createdAt.toISOString(),
    employee: r.employee,
    reviewedBy: r.reviewedBy,
  };
}

async function companyTimezone(db: Prisma.TransactionClient) {
  const c = await db.company.findFirst({ select: { timezone: true } });
  return c?.timezone ?? DEFAULT_TZ;
}

async function page(
  ctx: GraphQLContext,
  where: Prisma.RegularizationRequestWhereInput,
  p: { page: number; pageSize: number },
) {
  const [rows, total] = await ctx.prisma.$transaction([
    ctx.prisma.regularizationRequest.findMany({
      where,
      include,
      orderBy: { createdAt: "desc" },
      skip: (p.page - 1) * p.pageSize,
      take: p.pageSize,
    }),
    ctx.prisma.regularizationRequest.count({ where }),
  ]);
  return { items: rows.map(toDTO), total, page: p.page, pageSize: p.pageSize };
}

export const regularizationResolvers = {
  Query: {
    myRegularizations: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      requireAuth(ctx);
      const p = parseInput(pageInput, args);
      const { status } = parseInput(statusFilter, args);
      const employeeId = await ctx.getViewerEmployeeId();
      if (!employeeId) return { items: [], total: 0, page: p.page, pageSize: p.pageSize };
      return page(ctx, { employeeId, ...(status && { status }) }, p);
    },

    myRegularizationBalance: async (_: unknown, __: unknown, ctx: GraphQLContext) => {
      requireAuth(ctx);
      const employeeId = await ctx.getViewerEmployeeId();
      if (!employeeId) return { limit: MONTHLY_LIMIT, used: 0, remaining: MONTHLY_LIMIT };
      return balance(ctx.prisma, employeeId, new Date());
    },

    // what the viewer may review: HR sees everyone's (except their own), managers their reports'
    regularizationQueue: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      const user = requireRole(ctx, "SUPER_ADMIN", "ADMIN", "HR", "MANAGER");
      const p = parseInput(pageInput, args);
      const { status } = parseInput(statusFilter, args);
      const viewerId = await ctx.getViewerEmployeeId();

      const where: Prisma.RegularizationRequestWhereInput = {
        status: status ?? "PENDING",
        ...(viewerId && { employeeId: { not: viewerId } }),
      };
      if (!PRIVILEGED.includes(user.role)) {
        if (!viewerId) throw fail("No employee profile is linked to this account", "FORBIDDEN");
        where.employee = { managerId: viewerId };
      }
      return page(ctx, where, p);
    },
  },

  Mutation: {
    requestRegularization: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      const user = requireAuth(ctx);
      const { input } = parseInput(requestArgs, args);
      const employeeId = await ctx.getViewerEmployeeId();
      if (!employeeId) throw fail("No employee profile is linked to this account", "FORBIDDEN");

      const now = new Date();
      const tz = await companyTimezone(ctx.prisma);
      const today = companyDate(now, tz);
      const date = new Date(`${input.date}T00:00:00.000Z`);

      if (date.getTime() > today.getTime()) throw fail("You cannot regularize a future date");
      if (date.getTime() < today.getTime() - MAX_DAYS_BACK * DAY_MS) {
        throw fail(`Requests older than ${MAX_DAYS_BACK} days are not allowed`);
      }
      const entries = input.entries
        .map((e) => ({ clockIn: new Date(e.clockIn), clockOut: new Date(e.clockOut) }))
        .sort((a, b) => a.clockIn.getTime() - b.clockIn.getTime());
      entries.forEach((e, i) => {
        if (e.clockOut <= e.clockIn) throw fail("Clock-out must be after clock-in");
        if (e.clockOut > now) throw fail("Clock-out cannot be in the future");
        if (e.clockOut.getTime() - e.clockIn.getTime() > MAX_SESSION_HOURS * 3_600_000) {
          throw fail(`A session cannot exceed ${MAX_SESSION_HOURS} hours`);
        }
        if (companyDate(e.clockIn, tz).getTime() !== date.getTime()) {
          throw fail("Clock-in must fall on the selected date");
        }
        if (i > 0 && e.clockIn < entries[i - 1].clockOut) throw fail("Logs must not overlap each other");
      });
      const first = entries[0].clockIn;
      const last = entries[entries.length - 1].clockOut;

      const emp = await ctx.prisma.employee.findUniqueOrThrow({
        where: { id: employeeId },
        select: { status: true },
      });
      if (emp.status === "EXITED") throw fail("Exited employees cannot submit requests", "FORBIDDEN");

      const row = await ctx.prisma.$transaction(async (tx) => {
        const pending = await tx.regularizationRequest.findFirst({
          where: { employeeId, date, status: "PENDING" },
          select: { id: true },
        });
        if (pending) throw fail("You already have a pending request for that date");

        const bal = await balance(tx, employeeId, now);
        if (bal.remaining <= 0) {
          throw fail(`You have used all ${MONTHLY_LIMIT} regularization requests for this month`);
        }

        const created = await tx.regularizationRequest.create({
          data: {
            employeeId,
            date,
            clockIn: first,
            clockOut: last,
            entries: entries.map((e) => ({ clockIn: e.clockIn.toISOString(), clockOut: e.clockOut.toISOString() })),
            reason: input.reason,
          },
          include,
        });
        await writeAudit(tx, user.id, {
          action: "regularization.request",
          entity: "RegularizationRequest",
          entityId: created.id,
          changes: { date: input.date, entries: input.entries },
        });
        await notify(tx, {
          recipientIds: await reviewerNotificationRecipients(tx, employeeId),
          actorEmployeeId: employeeId,
          type: "REGULARIZATION_REQUESTED",
          title: "Regularization request submitted",
          body: `Attendance regularization requested for ${input.date}.`,
          entity: "RegularizationRequest",
          entityId: created.id,
          link: "/attendance/regularizations",
        });
        return created;
      });
      return toDTO(row);
    },

    cancelRegularization: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      const user = requireAuth(ctx);
      const { id: reqId } = parseInput(idArgs, args);
      const employeeId = await ctx.getViewerEmployeeId();

      const row = await ctx.prisma.$transaction(async (tx) => {
        const req = await tx.regularizationRequest.findUnique({ where: { id: reqId } });
        if (!req || req.employeeId !== employeeId) throw fail("Request not found");
        const done = await tx.regularizationRequest.updateMany({
          where: { id: reqId, status: "PENDING" },
          data: { status: "CANCELLED" },
        });
        if (done.count !== 1) throw fail("Only pending requests can be cancelled");
        await writeAudit(tx, user.id, {
          action: "regularization.cancel",
          entity: "RegularizationRequest",
          entityId: reqId,
          changes: {},
        });
        await notify(tx, {
          recipientIds: await reviewerNotificationRecipients(tx, req.employeeId),
          actorEmployeeId: employeeId,
          type: "REGULARIZATION_CANCELLED",
          title: "Regularization request cancelled",
          body: `The attendance regularization request for ${req.date.toISOString().slice(0, 10)} was cancelled.`,
          entity: "RegularizationRequest",
          entityId: reqId,
          link: "/attendance/regularizations?status=CANCELLED",
        });
        return tx.regularizationRequest.findUniqueOrThrow({ where: { id: reqId }, include });
      });
      return toDTO(row);
    },

    reviewRegularization: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      const user = requireRole(ctx, "SUPER_ADMIN", "ADMIN", "HR", "MANAGER");
      const { id: reqId, approve, note } = parseInput(reviewArgs, args);
      if (!approve && !note) throw fail("A note is required when rejecting");
      const viewerId = await ctx.getViewerEmployeeId();
      const now = new Date();

      const row = await ctx.prisma.$transaction(async (tx) => {
        const req = await tx.regularizationRequest.findUnique({
          where: { id: reqId },
          include: { employee: { select: { managerId: true, shiftId: true } } },
        });
        if (!req) throw fail("Request not found");
        if (req.status !== "PENDING") throw fail("This request has already been reviewed");
        if (viewerId && req.employeeId === viewerId) {
          throw fail("You cannot review your own request", "FORBIDDEN");
        }
        if (!PRIVILEGED.includes(user.role) && (!viewerId || req.employee.managerId !== viewerId)) {
          throw fail("Only the employee's manager or HR can review this request", "FORBIDDEN");
        }

        // claim it first, so two reviewers cannot both act
        const claimed = await tx.regularizationRequest.updateMany({
          where: { id: reqId, status: "PENDING" },
          data: {
            status: approve ? "APPROVED" : "REJECTED",
            reviewedById: viewerId,
            reviewedAt: now,
            reviewNote: note ?? null,
          },
        });
        if (claimed.count !== 1) throw fail("This request has already been reviewed");

        if (approve) {
          const tz = await companyTimezone(tx);
          const today = companyDate(now, tz);
          const shift =
            (req.employee.shiftId &&
              (await tx.shift.findUnique({ where: { id: req.employee.shiftId } }))) ||
            (await tx.shift.findFirst({ where: { isDefault: true } }));
          if (!shift) throw fail("No default shift is configured");

          const attendance = await tx.attendance.upsert({
            where: { employeeId_date: { employeeId: req.employeeId, date: req.date } },
            create: { employeeId: req.employeeId, date: req.date, shiftId: shift.id, status: "ABSENT" },
            update: {},
          });
          const sessions = await tx.attendanceSession.findMany({
            where: { attendanceId: attendance.id },
          });

          // a past day still open = forgot to clock out: the request supplies the real times
          const stale = sessions.find((s) => !s.clockOut);
          if (stale && req.date.getTime() >= today.getTime()) {
            throw fail("The employee is clocked in today; they must clock out first");
          }
          const entries = entriesOf(req);

          // existing sessions that overlap a requested log, or a forgotten open one, are replaced
          const replaced = sessions
            .filter((s) =>
              !s.clockOut || entries.some((e) => s.clockIn < e.clockOut && s.clockOut! > e.clockIn),
            )
            .map((s) => s.id);
          if (replaced.length) {
            await tx.attendanceSession.deleteMany({ where: { id: { in: replaced } } });
          }
          await tx.attendanceSession.createMany({
            data: entries.map((e) => ({
              attendanceId: attendance.id,
              employeeId: req.employeeId,
              clockIn: e.clockIn,
              clockOut: e.clockOut,
              source: "REGULARIZATION" as const,
            })),
          });

          const all = await tx.attendanceSession.findMany({
            where: { attendanceId: attendance.id },
            select: { clockIn: true, clockOut: true },
          });
          const workMinutes = sumWorkMinutes(all);
          const status = deriveStatus(workMinutes, shift, all.some((s) => !s.clockOut));
          await tx.attendance.update({
            where: { id: attendance.id },
            data: { workMinutes, status, shiftId: attendance.shiftId ?? shift.id },
          });
        }

        await writeAudit(tx, user.id, {
          action: approve ? "regularization.approve" : "regularization.reject",
          entity: "RegularizationRequest",
          entityId: reqId,
          changes: { note: note ?? null },
        });
        if (approve) await publishNotificationRefresh(tx, [req.employeeId]);
        else await notify(tx, {
          recipientIds: [req.employeeId],
          actorEmployeeId: viewerId,
          type: "REGULARIZATION_REJECTED",
          title: "Regularization rejected",
          body: `Your attendance regularization request for ${req.date.toISOString().slice(0, 10)} was rejected.${note ? ` Note: ${note}` : ""}`,
          entity: "RegularizationRequest",
          entityId: reqId,
          link: "/me/attendance/logs",
        });
        return tx.regularizationRequest.findUniqueOrThrow({ where: { id: reqId }, include });
      });
      return toDTO(row);
    },
  },
};