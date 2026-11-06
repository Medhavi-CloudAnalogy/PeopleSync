import { z } from "zod";
import { GraphQLError } from "graphql";
import type { Prisma, Role } from "@prisma/client";
import type { GraphQLContext } from "../../context";
import type { Resolvers, TimesheetStatus } from "../../generated/types";
import { requireAuth } from "../../../utils/guards";
import { parseInput, pageInput } from "../../../utils/validation";
import { writeAudit } from "../../../utils/audit";
import { managerOf, notify, publishNotificationRefresh } from "../../../utils/notifications";
import { companyDate } from "../../../utils/attendance";
import { isWeeklyOff } from "../../../utils/attendanceMetrics";
import { reportingHierarchy } from "../../../utils/reporting-hierarchy";

const DAY = 86_400_000;
const DEFAULT_TZ = "Asia/Kolkata";
const MAX_DAY_MINUTES = 24 * 60;
const FALLBACK_FULL_DAY = 480;
const PRIVILEGED: Role[] = ["SUPER_ADMIN", "ADMIN", "HR"];

type Db = Prisma.TransactionClient;

const fail = (message: string, code: "BAD_USER_INPUT" | "FORBIDDEN" | "NOT_FOUND" = "BAD_USER_INPUT") =>
  new GraphQLError(message, { extensions: { code } });

const dateStr = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD");
const idStr = z.string().min(1).max(50);

const weekArgs = z.object({ weekStart: dateStr });
const employeeWeekArgs = z.object({ employeeId: idStr, weekStart: dateStr });
const teamArgs = pageInput.extend({ weekStart: dateStr });
const saveArgs = z.object({
  weekStart: dateStr,
  entries: z
    .array(
      z
        .object({
          taskId: idStr,
          date: dateStr,
          minutes: z.number().int().min(0).max(MAX_DAY_MINUTES),
          comment: z.string().trim().max(2000).nullish(),
        })
        .refine((e) => e.minutes === 0 || !!e.comment, {
          message: "A comment is required for every time entry",
          path: ["comment"],
        }),
    )
    .min(1)
    .max(100),
});
const submitArgs = z.object({ weekStart: dateStr, dates: z.array(dateStr).max(7).nullish() });
const reviewArgs = z
  .object({
    employeeId: idStr,
    weekStart: dateStr,
    taskId: idStr,
    approve: z.boolean(),
    note: z.string().trim().max(500).nullish(),
  })
  .refine((v) => v.approve || (v.note && v.note.length >= 3), { message: "A note is required when rejecting" });

const empRef = { select: { id: true, employeeCode: true, firstName: true, lastName: true } } as const;
const taskInclude = {
  project: { select: { id: true, code: true, name: true, clientName: true } },
} satisfies Prisma.ProjectTaskInclude;
const entryInclude = {
  task: { include: taskInclude },
  reviewedBy: empRef,
  employee: empRef,
} satisfies Prisma.TimesheetEntryInclude;

type EntryRow = Prisma.TimesheetEntryGetPayload<{ include: typeof entryInclude }>;

const iso = (d: Date) => d.toISOString().slice(0, 10);
const toDate = (s: string) => new Date(`${s}T00:00:00.000Z`);
const addDays = (d: Date, n: number) => new Date(d.getTime() + n * DAY);

function weekStartOf(s: string) {
  const d = toDate(s);
  if (d.getUTCDay() !== 1) throw fail("weekStart must be a Monday");
  return d;
}

const toTaskRef = (t: EntryRow["task"]) => ({
  id: t.id, code: t.code, name: t.name, kind: t.kind, project: t.project,
});
const toEntryDTO = (e: EntryRow) => ({
  id: e.id,
  date: iso(e.date),
  minutes: e.minutes,
  comment: e.comment,
  status: e.status,
  reviewNote: e.reviewNote,
  reviewedAt: e.reviewedAt ? e.reviewedAt.toISOString() : null,
  reviewedBy: e.reviewedBy,
});

async function requireEmployeeId(ctx: GraphQLContext) {
  const id = await ctx.getViewerEmployeeId();
  if (!id) throw fail("No employee profile is linked to this account", "FORBIDDEN");
  return id;
}

const companyTz = async (db: Db) =>
  (await db.company.findFirst({ select: { timezone: true } }))?.timezone ?? DEFAULT_TZ;

// Direct managers can review their reports; project managers can review non-Learning
// time on their projects. Neither can review their own or a reporting ancestor's time.
const approverScope = (viewerId: string, ancestors: string[]): Prisma.TimesheetEntryWhereInput => ({
  employeeId: { not: viewerId },
  ...(ancestors.length ? { AND: [{ employeeId: { notIn: ancestors } }] } : {}),
  OR: [
    { employee: { managerId: viewerId } },
    {
      task: {
        kind: { not: "LEARNING" },
        project: { members: { some: { employeeId: viewerId, role: "MANAGER" } } },
      },
    },
  ],
});
const reviewable = (viewerId: string, ancestors: string[]): Prisma.TimesheetEntryWhereInput => ({
  AND: [{ status: "SUBMITTED" }, approverScope(viewerId, ancestors)],
});

async function entryAccess(db: Db, role: Role, viewerId: string, employeeId: string, hierarchy: Awaited<ReturnType<typeof reportingHierarchy>>) {
  if (employeeId === viewerId) {
    return (await db.employee.count({ where: { id: employeeId } }))
      ? { filter: {} satisfies Prisma.TimesheetEntryWhereInput }
      : null;
  }
  const notDraft: Prisma.TimesheetEntryWhereInput = { status: { not: "DRAFT" } };
  if (PRIVILEGED.includes(role)) {
    return (await db.employee.count({ where: { id: employeeId } }))
      ? { filter: notDraft }
      : null;
  }

  if (hierarchy.ancestors.includes(employeeId)) return null;
  const employee = await db.employee.findUnique({
    where: { id: employeeId },
    select: { managerId: true },
  });
  if (!employee) return null;
  if (hierarchy.descendants.includes(employeeId)) return { filter: notDraft };

  const managesProject = {
    members: { some: { employeeId: viewerId, role: "MANAGER" as const } },
  };
  const shared = await db.projectMember.findFirst({
    where: { employeeId, project: managesProject },
    select: { id: true },
  });
  if (!shared) return null;
  return {
    filter: {
      AND: [
        notDraft,
        { task: { kind: { not: "LEARNING" as const }, project: managesProject } },
      ],
    },
  };
}

function weekStatus(entries: { status: string }[]): TimesheetStatus {
  if (!entries.length) return "EMPTY";
  const s = entries.map((e) => e.status);
  if (s.includes("REJECTED")) return "REJECTED";
  if (s.every((x) => x === "APPROVED")) return "APPROVED";
  if (s.includes("APPROVED")) return "PARTIALLY_APPROVED";
  if (s.includes("SUBMITTED")) return "SUBMITTED";
  return "DRAFT";
}

const PAST_DUE_WEEKS = 8;
const rangeArgs = z.object({ from: dateStr, to: dateStr });

const mondayOf = (d: Date) => addDays(d, -((d.getUTCDay() + 6) % 7));

async function fullDayMinutes(db: Db, shiftId: string | null) {
  const shift =
    (shiftId && (await db.shift.findUnique({ where: { id: shiftId } }))) ||
    (await db.shift.findFirst({ where: { isDefault: true } }));
  return shift?.fullDayMinutes ?? FALLBACK_FULL_DAY;
}

// approved leave counts as time off on working days (public holidays join in Phase 3)
const leaveMinutesOn = (
  leaves: { fromDate: Date; toDate: Date; halfDay: string | null }[],
  date: Date,
  fullDay: number,
) => {
  if (isWeeklyOff(date)) return 0;
  const l = leaves.find((x) => x.fromDate <= date && x.toDate >= date);
  return l ? (l.halfDay ? Math.round(fullDay / 2) : fullDay) : 0;
};

function parseRange(args: unknown, maxDays: number) {
  const { from, to } = parseInput(rangeArgs, args);
  const a = toDate(from);
  const b = toDate(to);
  if (b < a) throw fail("End date is before start date");
  if ((b.getTime() - a.getTime()) / DAY > maxDays) throw fail(`Range can't exceed ${maxDays} days`);
  return { from: a, to: b };
}

// per-week numbers for `count` weeks starting at `first` (a Monday), in three queries
async function summarizeWeeks(db: Db, employeeId: string, first: Date, count: number) {
  const last = addDays(first, 7 * count - 1);
  const [emp, entries, leaves] = await Promise.all([
    db.employee.findUniqueOrThrow({ where: { id: employeeId }, select: { shiftId: true, joinedAt: true } }),
    db.timesheetEntry.findMany({
      where: { employeeId, date: { gte: first, lte: last } },
      select: { date: true, minutes: true, status: true, task: { select: { kind: true } } },
    }),
    db.leaveRequest.findMany({
      where: { employeeId, status: "APPROVED", fromDate: { lte: last }, toDate: { gte: first } },
      select: { fromDate: true, toDate: true, halfDay: true },
    }),
  ]);
  const fullDay = await fullDayMinutes(db, emp.shiftId);

  return Array.from({ length: count }, (_, i) => {
    const start = addDays(first, 7 * i);
    const end = addDays(start, 6);
    const days = Array.from({ length: 7 }, (_, d) => addDays(start, d));
    const inWeek = entries.filter((e) => e.date >= start && e.date <= end);
    return {
      start,
      end,
      beforeJoining: end < emp.joinedAt,
      expected: days.filter((d) => !isWeeklyOff(d)).length * fullDay,
      billable: inWeek.filter((e) => e.task.kind === "BILLABLE").reduce((t, e) => t + e.minutes, 0),
      nonBillable: inWeek.filter((e) => e.task.kind !== "BILLABLE").reduce((t, e) => t + e.minutes, 0),
      timeOff: days.reduce((t, d) => t + leaveMinutesOn(leaves, d, fullDay), 0),
      entryCount: inWeek.length,
      draftCount: inWeek.filter((e) => e.status === "DRAFT").length,
    };
  });
}

async function buildTimesheet(
  db: Db,
  employeeId: string,
  start: Date,
  opts: { entryFilter?: Prisma.TimesheetEntryWhereInput; reviewerId?: string; reviewerAncestors?: string[] } = {},
) {
  const end = addDays(start, 6);
  const [emp, entries, leaves] = await Promise.all([
    db.employee.findUniqueOrThrow({ where: { id: employeeId }, select: { shiftId: true } }),
    db.timesheetEntry.findMany({
      where: { AND: [{ employeeId, date: { gte: start, lte: end } }, opts.entryFilter ?? {}] },
      include: entryInclude,
      orderBy: { date: "asc" },
    }),
    db.leaveRequest.findMany({
      where: { employeeId, status: "APPROVED", fromDate: { lte: end }, toDate: { gte: start } },
      select: { fromDate: true, toDate: true, halfDay: true },
    }),
  ]);
  const fullDay = await fullDayMinutes(db, emp.shiftId);

  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i)).map((date) => {
    const off = isWeeklyOff(date);
    const minutes = entries.filter((e) => e.date.getTime() === date.getTime()).reduce((t, e) => t + e.minutes, 0);
    const timeOffMinutes = leaveMinutesOn(leaves, date, fullDay);
    return { date: iso(date), isWeeklyOff: off, minutes, timeOffMinutes };
  });

  const byTask = new Map<string, EntryRow[]>();
  for (const e of entries) byTask.set(e.taskId, [...(byTask.get(e.taskId) ?? []), e]);
  const reviewableTasks = opts.reviewerId
    ? new Set(
        (await db.timesheetEntry.findMany({
          where: { AND: [reviewable(opts.reviewerId, opts.reviewerAncestors ?? []), { employeeId, date: { gte: start, lte: end } }] },
          select: { taskId: true },
          distinct: ["taskId"],
        })).map((entry) => entry.taskId),
      )
    : new Set<string>();
  const rows = [...byTask.values()]
    .map((list) => ({
      task: toTaskRef(list[0].task),
      entries: list.map(toEntryDTO),
      canReview: reviewableTasks.has(list[0].taskId),
    }))
    .sort((a, b) => a.task.project.name.localeCompare(b.task.project.name) || a.task.code.localeCompare(b.task.code));

  const billable = entries.filter((e) => e.task.kind === "BILLABLE").reduce((t, e) => t + e.minutes, 0);
  const nonBillable = entries.filter((e) => e.task.kind !== "BILLABLE").reduce((t, e) => t + e.minutes, 0); // incl. Learning
  const timeOff = days.reduce((t, d) => t + d.timeOffMinutes, 0);

  return {
    weekStart: iso(start),
    weekEnd: iso(end),
    status: weekStatus(entries),
    days,
    rows,
    totals: {
      expectedMinutes: days.filter((d) => !d.isWeeklyOff).length * fullDay,
      loggedMinutes: billable + nonBillable + timeOff,
      billableMinutes: billable,
      nonBillableMinutes: nonBillable,
      timeOffMinutes: timeOff,
    },
  };
}

export const timesheetResolvers = {
  Query: {
    myTimesheet: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      requireAuth(ctx);
      const employeeId = await requireEmployeeId(ctx);
      const { weekStart } = parseInput(weekArgs, args);
      return buildTimesheet(ctx.prisma, employeeId, weekStartOf(weekStart));
    },

    employeeTimesheet: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      const user = requireAuth(ctx);
      const { employeeId, weekStart } = parseInput(employeeWeekArgs, args);
      const viewerId = await requireEmployeeId(ctx);
      const hierarchy = await reportingHierarchy(ctx.prisma, viewerId);
      const access = await entryAccess(ctx.prisma, user.role, viewerId, employeeId, hierarchy);
      if (!access) throw fail("You can't view this employee's timesheet", "FORBIDDEN");
      return buildTimesheet(ctx.prisma, employeeId, weekStartOf(weekStart), {
        entryFilter: access.filter,
        reviewerId: viewerId,
        reviewerAncestors: hierarchy.ancestors,
      });
    },

    teamTimesheets: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      const user = requireAuth(ctx);
      const { weekStart, page, pageSize, search } = parseInput(teamArgs, args);
      const viewerId = await requireEmployeeId(ctx);
      const start = weekStartOf(weekStart);
      const end = addDays(start, 6);
      const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));
      const privileged = PRIVILEGED.includes(user.role);
      const hierarchy = await reportingHierarchy(ctx.prisma, viewerId);
      const descendantIds = new Set(hierarchy.descendants);

      const managed = await ctx.prisma.projectMember.findMany({
        where: { employeeId: viewerId, role: "MANAGER" },
        select: { projectId: true },
      });
      const managedIds = new Set(managed.map((member) => member.projectId));

      const scope: Prisma.EmployeeWhereInput = privileged
        ? {}
        : {
            OR: [
              { id: { in: hierarchy.descendants } },
              ...(managedIds.size
                ? [{ projectMemberships: { some: { projectId: { in: [...managedIds] } } } }]
                : []),
            ],
          };
      const people = await ctx.prisma.employee.findMany({
        where: {
          AND: [
            { status: { not: "EXITED" }, id: { not: viewerId, ...(!privileged && { notIn: hierarchy.ancestors }) } },
            scope,
            ...(search
              ? [{
                  OR: [
                    { firstName: { contains: search, mode: "insensitive" as const } },
                    { lastName: { contains: search, mode: "insensitive" as const } },
                    { employeeCode: { contains: search, mode: "insensitive" as const } },
                  ],
                }]
              : []),
          ],
        },
        select: {
          id: true,
          employeeCode: true,
          firstName: true,
          lastName: true,
          shiftId: true,
        },
        orderBy: { firstName: "asc" },
        take: 1000,
      });
      if (!people.length) return { items: [], total: 0, page, pageSize };
      const ids = people.map((person) => person.id);

      const [entries, leaves, shifts, pending] = await Promise.all([
        ctx.prisma.timesheetEntry.findMany({
          where: { employeeId: { in: ids }, status: { not: "DRAFT" }, date: { gte: start, lte: end } },
          select: {
            employeeId: true,
            minutes: true,
            status: true,
            task: { select: { kind: true, projectId: true } },
          },
        }),
        ctx.prisma.leaveRequest.findMany({
          where: { employeeId: { in: ids }, status: "APPROVED", fromDate: { lte: end }, toDate: { gte: start } },
          select: { employeeId: true, fromDate: true, toDate: true, halfDay: true },
        }),
        ctx.prisma.shift.findMany({ select: { id: true, fullDayMinutes: true, isDefault: true } }),
        ctx.prisma.timesheetEntry.findMany({
          where: { AND: [reviewable(viewerId, hierarchy.ancestors), { employeeId: { in: ids }, date: { gte: start, lte: end } }] },
          select: { employeeId: true, taskId: true },
          distinct: ["employeeId", "taskId"],
        }),
      ]);

      const fullDayByShift = new Map(shifts.map((shift) => [shift.id, shift.fullDayMinutes]));
      const defaultFullDay = shifts.find((shift) => shift.isDefault)?.fullDayMinutes ?? FALLBACK_FULL_DAY;
      const workingDays = days.filter((day) => !isWeeklyOff(day)).length;
      const pendingBy = new Map<string, number>();
      for (const item of pending) pendingBy.set(item.employeeId, (pendingBy.get(item.employeeId) ?? 0) + 1);

      const rows = people.map((person) => {
        const fullDay = (person.shiftId && fullDayByShift.get(person.shiftId)) || defaultFullDay;
        const visible = entries.filter(
          (entry) =>
            entry.employeeId === person.id &&
            (privileged ||
              descendantIds.has(person.id) ||
              (entry.task.kind !== "LEARNING" && managedIds.has(entry.task.projectId))),
        );
        const timeOff = days.reduce(
          (total, day) => total + leaveMinutesOn(leaves.filter((leave) => leave.employeeId === person.id), day, fullDay),
          0,
        );
        return {
          employee: {
            id: person.id,
            employeeCode: person.employeeCode,
            firstName: person.firstName,
            lastName: person.lastName,
          },
          status: weekStatus(visible),
          loggedMinutes: visible.reduce((total, entry) => total + entry.minutes, 0) + timeOff,
          expectedMinutes: workingDays * fullDay,
          pendingCount: pendingBy.get(person.id) ?? 0,
        };
      });
      rows.sort(
        (a, b) =>
          b.pendingCount - a.pendingCount ||
          a.employee.firstName.localeCompare(b.employee.firstName),
      );
      return {
        items: rows.slice((page - 1) * pageSize, page * pageSize),
        total: rows.length,
        page,
        pageSize,
      };
    },

    timesheetQueue: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      requireAuth(ctx);
      const { page, pageSize } = parseInput(pageInput, args);
      const viewerId = await ctx.getViewerEmployeeId();
      if (!viewerId) return { items: [], total: 0, page, pageSize };

      const hierarchy = await reportingHierarchy(ctx.prisma, viewerId);
      const rows = await ctx.prisma.timesheetEntry.findMany({
        where: reviewable(viewerId, hierarchy.ancestors),
        include: entryInclude,
        orderBy: { date: "asc" },
      });

      // one approval item per employee + week + task (pending sets are small, so grouping in JS is fine)
      const groups = new Map<string, { employee: EntryRow["employee"]; weekStart: string; task: EntryRow["task"]; entries: EntryRow[] }>();
      for (const e of rows) {
        const monday = addDays(e.date, -((e.date.getUTCDay() + 6) % 7));
        const key = `${e.employeeId}|${iso(monday)}|${e.taskId}`;
        const g = groups.get(key) ?? { employee: e.employee, weekStart: iso(monday), task: e.task, entries: [] };
        g.entries.push(e);
        groups.set(key, g);
      }
      const items = [...groups.values()]
        .sort((a, b) => a.weekStart.localeCompare(b.weekStart)) // oldest first
        .map((g) => ({
          employee: g.employee,
          weekStart: g.weekStart,
          task: toTaskRef(g.task),
          entries: g.entries.map(toEntryDTO),
          totalMinutes: g.entries.reduce((t, e) => t + e.minutes, 0),
        }));
      return { items: items.slice((page - 1) * pageSize, page * pageSize), total: items.length, page, pageSize };
    },

    // "Timesheet Activity" feed: events in the same minute by the same person merge into one line
    myTimesheetActivity: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      requireAuth(ctx);
      const employeeId = await requireEmployeeId(ctx);
      const { weekStart } = parseInput(weekArgs, args);
      const events = await ctx.prisma.timesheetEvent.findMany({
        where: { employeeId, weekStart: weekStartOf(weekStart) },
        include: { actor: empRef },
        orderBy: { createdAt: "desc" },
      });
      const groups = new Map<string, { action: (typeof events)[number]["action"]; actor: (typeof events)[number]["actor"]; taskCount: number; days: number; note: string | null; createdAt: Date }>();
      for (const e of events) {
        const key = `${e.actorId}|${e.action}|${e.createdAt.toISOString().slice(0, 16)}`;
        const g = groups.get(key);
        if (g) {
          g.taskCount += 1;
          g.days += e.days;
          g.note = g.note ?? e.note;
        } else {
          groups.set(key, { action: e.action, actor: e.actor, taskCount: 1, days: e.days, note: e.note, createdAt: e.createdAt });
        }
      }
      return [...groups.values()].map((g) => ({ ...g, createdAt: g.createdAt.toISOString() }));
    },

    myRejectedTimesheets: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      requireAuth(ctx);
      const employeeId = await requireEmployeeId(ctx);
      const { page, pageSize } = parseInput(pageInput, args);
      const rows = await ctx.prisma.timesheetEntry.findMany({
        where: { employeeId, status: "REJECTED" },
        include: entryInclude,
        orderBy: { date: "desc" },
      });
      const groups = new Map<string, { weekStart: string; task: EntryRow["task"]; entries: EntryRow[] }>();
      for (const e of rows) {
        const weekStart = iso(mondayOf(e.date));
        const key = `${weekStart}|${e.taskId}`;
        const g = groups.get(key) ?? { weekStart, task: e.task, entries: [] };
        g.entries.push(e);
        groups.set(key, g);
      }
      const items = [...groups.values()].map((g) => ({
        weekStart: g.weekStart,
        task: toTaskRef(g.task),
        entries: g.entries.reverse().map(toEntryDTO),
        totalMinutes: g.entries.reduce((t, e) => t + e.minutes, 0),
      }));
      return { items: items.slice((page - 1) * pageSize, page * pageSize), total: items.length, page, pageSize };
    },

    // the last 8 complete weeks that are unsubmitted, or empty while the person was allocated and working
    myPastDueTimesheets: async (_: unknown, __: unknown, ctx: GraphQLContext) => {
      requireAuth(ctx);
      const employeeId = await requireEmployeeId(ctx);
      const [emp, projects] = await Promise.all([
        ctx.prisma.employee.findUniqueOrThrow({ where: { id: employeeId }, select: { joinedAt: true } }),
        ctx.prisma.project.findMany({
          where: { status: "ACTIVE", members: { some: { employeeId } } },
          select: { startsOn: true },
        }),
      ]);
      if (!projects.length) return []; // nothing to log time against

      // due from the earliest week an allocated project was running; open-ended projects count from joining
      const earliest = Math.min(...projects.map((p) => (p.startsOn ?? emp.joinedAt).getTime()));
      const since = new Date(Math.max(emp.joinedAt.getTime(), earliest));

      const today = companyDate(new Date(), await companyTz(ctx.prisma));
      const weeks = await summarizeWeeks(ctx.prisma, employeeId, addDays(mondayOf(today), -7 * PAST_DUE_WEEKS), PAST_DUE_WEEKS);
      return weeks
        .filter((w) => w.end >= since && (w.draftCount > 0 || (w.entryCount === 0 && w.timeOff < w.expected)))
        .map((w) => ({
          weekStart: iso(w.start),
          weekEnd: iso(w.end),
          reason: w.draftCount > 0 ? ("UNSUBMITTED" as const) : ("MISSING" as const),
          loggedMinutes: w.billable + w.nonBillable + w.timeOff,
          expectedMinutes: w.expected,
        }))
        .reverse(); // newest first
    },

    myProjectTime: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      requireAuth(ctx);
      const employeeId = await requireEmployeeId(ctx);
      const { from, to } = parseRange(args, 366);
      const entries = await ctx.prisma.timesheetEntry.findMany({
        where: { employeeId, date: { gte: from, lte: to } },
        include: entryInclude,
      });
      const byProject = new Map<string, {
        project: EntryRow["task"]["project"]; totalMinutes: number; approvedMinutes: number;
        tasks: Map<string, { task: EntryRow["task"]; minutes: number }>;
      }>();
      for (const e of entries) {
        const p = byProject.get(e.task.projectId) ?? {
          project: e.task.project, totalMinutes: 0, approvedMinutes: 0, tasks: new Map(),
        };
        p.totalMinutes += e.minutes;
        if (e.status === "APPROVED") p.approvedMinutes += e.minutes;
        const t = p.tasks.get(e.taskId) ?? { task: e.task, minutes: 0 };
        t.minutes += e.minutes;
        p.tasks.set(e.taskId, t);
        byProject.set(e.task.projectId, p);
      }
      return [...byProject.values()]
        .map((p) => ({
          project: p.project,
          totalMinutes: p.totalMinutes,
          approvedMinutes: p.approvedMinutes,
          tasks: [...p.tasks.values()]
            .map((t) => ({ task: toTaskRef(t.task), minutes: t.minutes }))
            .sort((a, b) => a.task.code.localeCompare(b.task.code)),
        }))
        .sort((a, b) => a.project.name.localeCompare(b.project.name));
    },

    // one project's timesheets, grouped by week (the Project Time tab)
    myProjectTimesheets: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      requireAuth(ctx);
      const employeeId = await requireEmployeeId(ctx);
      const { projectId } = parseInput(z.object({ projectId: idStr }).passthrough(), args);
      const { from, to } = parseRange(args, 366);
      const entries = await ctx.prisma.timesheetEntry.findMany({
        where: { employeeId, date: { gte: from, lte: to }, task: { projectId }, status: { not: "DRAFT" } },
        include: entryInclude,
      });
      const byWeek = new Map<string, typeof entries>();
      for (const e of entries) {
        const key = iso(mondayOf(e.date));
        byWeek.set(key, [...(byWeek.get(key) ?? []), e]);
      }
      const weeks = [...byWeek.entries()]
        .sort(([a], [b]) => b.localeCompare(a))
        .map(([weekStart, list]) => {
          const billable = list.filter((e) => e.task.kind === "BILLABLE").reduce((t, e) => t + e.minutes, 0);
          const total = list.reduce((t, e) => t + e.minutes, 0);
          const tasks = new Map<string, { task: (typeof list)[number]["task"]; minutes: number }>();
          for (const e of list) {
            const t = tasks.get(e.taskId) ?? { task: e.task, minutes: 0 };
            t.minutes += e.minutes;
            tasks.set(e.taskId, t);
          }
          const submitted = list.map((e) => e.submittedAt).filter((d): d is Date => !!d);
          return {
            weekStart,
            weekEnd: iso(addDays(toDate(weekStart), 6)),
            submittedAt: submitted.length ? new Date(Math.max(...submitted.map((d) => d.getTime()))).toISOString() : null,
            billableMinutes: billable,
            nonBillableMinutes: total - billable,
            totalMinutes: total,
            status: weekStatus(list),
            tasks: [...tasks.values()]
              .map((t) => ({ task: toTaskRef(t.task), minutes: t.minutes }))
              .sort((a, b) => a.task.code.localeCompare(b.task.code)),
          };
        });
      const sum = (k: "billableMinutes" | "nonBillableMinutes" | "totalMinutes") => weeks.reduce((t, w) => t + w[k], 0);
      return {
        totalMinutes: sum("totalMinutes"),
        billableMinutes: sum("billableMinutes"),
        nonBillableMinutes: sum("nonBillableMinutes"),
        weeks,
      };
    },

    myTimeSummary: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      requireAuth(ctx);
      const employeeId = await requireEmployeeId(ctx);
      const { from, to } = parseRange(args, 26 * 7);
      const first = mondayOf(from);
      const count = Math.round((mondayOf(to).getTime() - first.getTime()) / (7 * DAY)) + 1;

      const weeks = (await summarizeWeeks(ctx.prisma, employeeId, first, count)).map((w) => ({
        weekStart: iso(w.start),
        expectedMinutes: w.expected,
        billableMinutes: w.billable,
        nonBillableMinutes: w.nonBillable,
        timeOffMinutes: w.timeOff,
        loggedMinutes: w.billable + w.nonBillable + w.timeOff,
      }));
      const sum = (k: Exclude<keyof (typeof weeks)[number], "weekStart">) => weeks.reduce((t, w) => t + w[k], 0);
      return {
        weeks,
        totals: {
          expectedMinutes: sum("expectedMinutes"),
          loggedMinutes: sum("loggedMinutes"),
          billableMinutes: sum("billableMinutes"),
          nonBillableMinutes: sum("nonBillableMinutes"),
          timeOffMinutes: sum("timeOffMinutes"),
        },
      };
    },
  },

  Mutation: {
    saveTimesheetEntries: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      const user = requireAuth(ctx);
      const { weekStart, entries } = parseInput(saveArgs, args);
      const employeeId = await requireEmployeeId(ctx);
      const start = weekStartOf(weekStart);
      const end = addDays(start, 6);

      const parsed = entries.map((e) => ({ ...e, date: toDate(e.date) }));
      const seen = new Set<string>();
      for (const e of parsed) {
        if (e.date < start || e.date > end) throw fail(`${iso(e.date)} is outside the selected week`);
        const key = `${e.taskId}|${iso(e.date)}`;
        if (seen.has(key)) throw fail("Duplicate entry for the same task and day");
        seen.add(key);
      }

      return ctx.prisma.$transaction(async (tx) => {
        const today = companyDate(new Date(), await companyTz(tx));
        const taskIds = [...new Set(parsed.map((e) => e.taskId))];

        // only tasks on ACTIVE projects the employee is allocated to
        const tasks = await tx.projectTask.findMany({
          where: { id: { in: taskIds }, isActive: true, project: { status: "ACTIVE", members: { some: { employeeId } } } },
          include: { project: { select: { startsOn: true, endsOn: true } } },
        });
        const taskById = new Map(tasks.map((t) => [t.id, t]));
        const existing = await tx.timesheetEntry.findMany({
          where: { employeeId, taskId: { in: taskIds }, date: { gte: start, lte: end } },
        });
        const existingBy = new Map(existing.map((e) => [`${e.taskId}|${iso(e.date)}`, e]));

        for (const e of parsed) {
          const cur = existingBy.get(`${e.taskId}|${iso(e.date)}`);
          if (cur && (cur.status === "APPROVED" || cur.status === "SUBMITTED")) {
            throw fail(`${iso(e.date)}: this entry is ${cur.status.toLowerCase()} and can't be edited`);
          }
          if (e.minutes === 0) {
            if (cur) await tx.timesheetEntry.delete({ where: { id: cur.id } });
            continue;
          }
          const task = taskById.get(e.taskId);
          if (!task) throw fail("You are not allocated to this task, or it is no longer active");
          const { startsOn, endsOn } = task.project;
          if ((startsOn && e.date < startsOn) || (endsOn && e.date > endsOn)) {
            throw fail(`${iso(e.date)} is outside the project's dates`);
          }

          // editing a rejected entry puts it back to draft for resubmission
          const data = {
            minutes: e.minutes,
            comment: e.comment ?? null,
            status: "DRAFT" as const,
            submittedAt: null,
            reviewedById: null,
            reviewedAt: null,
            reviewNote: null,
          };
          if (cur) await tx.timesheetEntry.update({ where: { id: cur.id }, data });
          else await tx.timesheetEntry.create({ data: { ...data, employeeId, taskId: e.taskId, date: e.date } });
        }

        // a day can't exceed 24h across all tasks
        const perDay = await tx.timesheetEntry.groupBy({
          by: ["date"],
          where: { employeeId, date: { gte: start, lte: end } },
          _sum: { minutes: true },
        });
        const over = perDay.find((d) => (d._sum.minutes ?? 0) > MAX_DAY_MINUTES);
        if (over) throw fail(`${iso(over.date)}: total time exceeds 24 hours`);

        await writeAudit(tx, user.id, {
          action: "timesheet.save",
          entity: "Timesheet",
          entityId: `${employeeId}:${weekStart}`,
          changes: { entries: parsed.length },
        });
        return buildTimesheet(tx, employeeId, start);
      });
    },

    submitTimesheet: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      const user = requireAuth(ctx);
      const { weekStart, dates } = parseInput(submitArgs, args);
      const employeeId = await requireEmployeeId(ctx);
      const start = weekStartOf(weekStart);
      const end = addDays(start, 6);
      const only = dates?.length ? dates.map(toDate) : null;
      if (only?.some((d) => d < start || d > end)) throw fail("Dates must be within the selected week");

      return ctx.prisma.$transaction(async (tx) => {
        const today = companyDate(new Date(), await companyTz(tx));
        if (only?.some((d) => d > today)) throw fail("Future days can be saved as draft but not submitted yet");
        // future-dated drafts stay as drafts until their day arrives
        const pending = await tx.timesheetEntry.findMany({
          where: {
            employeeId,
            status: "DRAFT",
            date: only ? { in: only } : { gte: start, lte: end < today ? end : today },
          },
          select: { id: true, taskId: true },
        });
        if (!pending.length) throw fail("Nothing to submit");

        await tx.timesheetEntry.updateMany({
          where: { id: { in: pending.map((p) => p.id) }, status: "DRAFT" },
          data: { status: "SUBMITTED", submittedAt: new Date() },
        });
        const perTask = new Map<string, number>();
        for (const p of pending) perTask.set(p.taskId, (perTask.get(p.taskId) ?? 0) + 1);
        await tx.timesheetEvent.createMany({
          data: [...perTask].map(([taskId, days]) => ({
            employeeId, weekStart: start, actorId: employeeId, action: "SUBMITTED" as const, taskId, days,
          })),
        });
        await writeAudit(tx, user.id, {
          action: "timesheet.submit",
          entity: "Timesheet",
          entityId: `${employeeId}:${weekStart}`,
          changes: { entries: pending.length },
        });
        const hierarchy = await reportingHierarchy(tx, employeeId);
        const managerId = await managerOf(tx, employeeId);
        const projectManagers = await tx.projectMember.findMany({
          where: {
            role: "MANAGER",
            employee: { status: "ACTIVE", user: { isActive: true } },
            project: { tasks: { some: { id: { in: [...perTask.keys()] }, kind: { not: "LEARNING" } } } },
          },
          select: { employeeId: true },
        });
        const recipientIds = [...new Set([managerId, ...projectManagers.map((member) => member.employeeId)]
          .filter((id): id is string => !!id && id !== employeeId && !hierarchy.descendants.includes(id)))];
        await notify(tx, {
          recipientIds,
          actorEmployeeId: employeeId,
          type: "TIMESHEET_SUBMITTED",
          title: "Timesheet submitted",
          body: `A timesheet for the week of ${weekStart} was submitted for review.`,
          entity: "Timesheet",
          entityId: `${employeeId}:${weekStart}`,
          link: "/timesheets/queue",
        });
        return buildTimesheet(tx, employeeId, start);
      });
    },

    // approve or reject one task's submitted entries for a week; returns how many entries were reviewed
    reviewTimesheet: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      const user = requireAuth(ctx);
      const { employeeId, weekStart, taskId, approve, note } = parseInput(reviewArgs, args);
      const reviewerId = await requireEmployeeId(ctx);
      const start = weekStartOf(weekStart);
      const end = addDays(start, 6);

      return ctx.prisma.$transaction(async (tx) => {
        const hierarchy = await reportingHierarchy(tx, reviewerId);
        const pending = await tx.timesheetEntry.findMany({
          // AND, so the rule's "not your own time" check can't be overridden by employeeId below
          where: { AND: [reviewable(reviewerId, hierarchy.ancestors), { employeeId, taskId, date: { gte: start, lte: end } }] },
          select: { id: true },
        });
        if (!pending.length) {
          // only reveal status to someone who really is an approver for these entries
          const mine = await tx.timesheetEntry.findMany({
            where: { AND: [approverScope(reviewerId, hierarchy.ancestors), { employeeId, taskId, date: { gte: start, lte: end } }] },
            select: { status: true },
          });
          if (!mine.length) throw fail("No entries found for this employee, task and week, or you are not an approver for them", "FORBIDDEN");
          const states = [...new Set(mine.map((m) => m.status.toLowerCase()))].join(", ");
          throw fail(`Nothing to review: these entries are ${states}`);
        }
        const ids = pending.map((p) => p.id);

        const res = await tx.timesheetEntry.updateMany({
          where: { id: { in: ids }, status: "SUBMITTED" }, // guarded: a concurrent reviewer can't be overwritten
          data: {
            status: approve ? "APPROVED" : "REJECTED",
            reviewedById: reviewerId,
            reviewedAt: new Date(),
            reviewNote: note ?? null,
          },
        });
        if (res.count !== ids.length) throw fail("Some entries were just reviewed by someone else. Refresh and retry");

        await tx.timesheetEvent.create({
          data: {
            employeeId, weekStart: start, actorId: reviewerId, taskId,
            action: approve ? "APPROVED" : "REJECTED", days: ids.length, note: note ?? null,
          },
        });
        await writeAudit(tx, user.id, {
          action: approve ? "timesheet.approve" : "timesheet.reject",
          entity: "Timesheet",
          entityId: `${employeeId}:${weekStart}`,
          changes: { taskId, entries: ids.length, note: note ?? null },
        });
        if (approve) await publishNotificationRefresh(tx, [employeeId]);
        else await notify(tx, {
          recipientIds: [employeeId],
          actorEmployeeId: reviewerId,
          type: "TIMESHEET_REJECTED",
          title: "Timesheet entries rejected",
          body: `${ids.length} timesheet entr${ids.length === 1 ? "y was" : "ies were"} rejected for the week of ${weekStart}.${note ? ` Note: ${note}` : ""}`,
          entity: "Timesheet",
          entityId: `${employeeId}:${weekStart}`,
          link: `/me/timesheet/all-timesheets?fromTimesheet=false&week=${weekStart}`,
        });
        return ids.length;
      });
    },
  },
} satisfies Pick<Resolvers, "Query" | "Mutation">;