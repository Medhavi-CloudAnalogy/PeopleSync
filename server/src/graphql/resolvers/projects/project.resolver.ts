import { z } from "zod";
import { GraphQLError } from "graphql";
import type { Prisma, Role } from "@prisma/client";
import type { GraphQLContext } from "../../context";
import { requireAuth } from "../../../utils/guards";
import { parseInput, pageInput } from "../../../utils/validation";
import { writeAudit } from "../../../utils/audit";
import { nextProjectCode } from "../../../utils/project-code";
import { notify } from "../../../utils/notifications";
import config from "../../../config";

const PRIVILEGED: Role[] = ["SUPER_ADMIN", "ADMIN", "HR"];

const fail = (message: string, code: "BAD_USER_INPUT" | "FORBIDDEN" | "NOT_FOUND") =>
  new GraphQLError(message, { extensions: { code } });
const isUnique = (e: unknown) => (e as { code?: string }).code === "P2002";
const day = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : null);
const toDate = (s?: string | null) => (s ? new Date(`${s}T00:00:00.000Z`) : null);

const dateStr = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD");
const idStr = z.string().min(1).max(50);
const kindEnum = z.enum(["BILLABLE", "NON_BILLABLE", "LEARNING"]);
const statusEnum = z.enum(["ACTIVE", "ON_HOLD", "CLOSED"]);

const projectBody = z
  .object({
    name: z.string().trim().min(2).max(100),
    clientName: z.string().trim().max(100).nullish(),
    startsOn: dateStr.nullish(),
    endsOn: dateStr.nullish(),
  })
  .refine((v) => !(v.startsOn && v.endsOn) || v.endsOn >= v.startsOn, { message: "End date is before start date" });
const taskBody = z.object({ name: z.string().trim().min(2).max(100), kind: kindEnum.nullish() });

const listArgs = z.object({ search: z.string().trim().max(100).nullish() });
const listFilters = z.object({ search: z.string().trim().max(100).nullish(), status: statusEnum.nullish() });
const idArgs = z.object({ id: idStr });
const createArgs = z.object({ input: projectBody });
const updateArgs = z.object({ id: idStr, input: projectBody });
const statusArgs = z.object({ id: idStr, status: statusEnum });
const memberArgs = z.object({ projectId: idStr, employeeId: idStr, role: z.enum(["MANAGER", "MEMBER"]).nullish() });
const removeArgs = z.object({ projectId: idStr, employeeId: idStr });
const createTaskArgs = z.object({ projectId: idStr, input: taskBody });
const updateTaskArgs = z.object({ id: idStr, input: taskBody });
const taskActiveArgs = z.object({ id: idStr, isActive: z.boolean() });

const empRef = { select: { id: true, employeeCode: true, firstName: true, lastName: true } } as const;
const projectInclude = {
  members: { include: { employee: empRef }, orderBy: [{ role: "asc" }, { employee: { firstName: "asc" } }] },
  tasks: { orderBy: { code: "asc" } },
  createdBy: { select: { email: true } },
  updatedBy: { select: { email: true } },
} satisfies Prisma.ProjectInclude;

type ProjectRow = Prisma.ProjectGetPayload<{ include: typeof projectInclude }>;
const toDTO = ({ createdBy, updatedBy, createdAt, updatedAt, ...p }: ProjectRow) => ({
  ...p,
  startsOn: day(p.startsOn),
  endsOn: day(p.endsOn),
  createdAt: createdAt.toISOString(),
  updatedAt: updatedAt.toISOString(),
  createdBy: createdBy?.email ?? null,
  updatedBy: updatedBy?.email ?? null,
});

// any change under a project (members, tasks) counts as an update of the project itself
const touch = (tx: Prisma.TransactionClient, projectId: string, userId: string) =>
  tx.project.update({ where: { id: projectId }, data: { updatedById: userId }, select: { id: true } });
const load = async (db: Prisma.TransactionClient, projectId: string) =>
  toDTO(await db.project.findUniqueOrThrow({ where: { id: projectId }, include: projectInclude }));

const projectFields = (i: z.infer<typeof projectBody>) => ({
  name: i.name,
  clientName: i.clientName ?? null,
  startsOn: toDate(i.startsOn),
  endsOn: toDate(i.endsOn),
});

const requirePrivileged = (role: Role) => {
  if (!PRIVILEGED.includes(role)) throw fail("Forbidden", "FORBIDDEN");
};

// admin roles, or a project manager of this project
async function requireManage(ctx: GraphQLContext, role: Role, projectId: string) {
  if (PRIVILEGED.includes(role)) return;
  const viewerId = await ctx.getViewerEmployeeId();
  const m = viewerId
    ? await ctx.prisma.projectMember.findUnique({
        where: { projectId_employeeId: { projectId, employeeId: viewerId } },
        select: { role: true },
      })
    : null;
  if (m?.role !== "MANAGER") throw fail("Forbidden", "FORBIDDEN");
}

export const projectResolvers = {
  Query: {
    // feeds the Add Time Entry picker and the "Projects Allocated" tab
    myAllocatedProjects: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      requireAuth(ctx);
      const employeeId = await ctx.getViewerEmployeeId();
      if (!employeeId) return [];
      const { search } = parseInput(listArgs, args);

      const rows = await ctx.prisma.projectMember.findMany({
        where: {
          employeeId,
          project: {
            status: "ACTIVE",
            ...(search && {
              OR: [
                { name: { contains: search, mode: "insensitive" } },
                { code: { contains: search, mode: "insensitive" } },
                { clientName: { contains: search, mode: "insensitive" } },
              ],
            }),
          },
        },
        orderBy: { project: { name: "asc" } },
        select: {
          role: true,
          project: {
            select: {
              id: true, code: true, name: true, clientName: true, startsOn: true, endsOn: true, status: true,
              members: { where: { role: "MANAGER" }, select: { employee: empRef } },
              tasks: {
                where: { isActive: true },
                orderBy: { code: "asc" },
                select: { id: true, code: true, name: true, kind: true, isActive: true },
              },
            },
          },
        },
      });
      return rows.map(({ role, project: { members, ...p } }) => ({
        ...p,
        role,
        managers: members.map((m) => m.employee),
        startsOn: day(p.startsOn),
        endsOn: day(p.endsOn),
      }));
    },

    projects: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      const user = requireAuth(ctx);
      const { page, pageSize } = parseInput(pageInput, args);
      const f = parseInput(listFilters, args);

      const where: Prisma.ProjectWhereInput = {
        ...(f.status && { status: f.status }),
        ...(f.search && {
          OR: [
            { name: { contains: f.search, mode: "insensitive" } },
            { code: { contains: f.search, mode: "insensitive" } },
            { clientName: { contains: f.search, mode: "insensitive" } },
          ],
        }),
      };
      if (!PRIVILEGED.includes(user.role)) {
        const viewerId = await ctx.getViewerEmployeeId();
        if (!viewerId) return { items: [], total: 0, page, pageSize };
        where.members = { some: { employeeId: viewerId, role: "MANAGER" } };
      }
      const [rows, total] = await ctx.prisma.$transaction([
        ctx.prisma.project.findMany({
          where, include: projectInclude, orderBy: { name: "asc" },
          skip: (page - 1) * pageSize, take: pageSize,
        }),
        ctx.prisma.project.count({ where }),
      ]);
      return { items: rows.map(toDTO), total, page, pageSize };
    },

    project: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      const user = requireAuth(ctx);
      const { id } = parseInput(idArgs, args);
      await requireManage(ctx, user.role, id);
      const row = await ctx.prisma.project.findUnique({ where: { id }, include: projectInclude });
      return row ? toDTO(row) : null;
    },
  },

  Mutation: {
    createProject: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      const user = requireAuth(ctx);
      requirePrivileged(user.role);
      const { input } = parseInput(createArgs, args);
      try {
        return await ctx.prisma.$transaction(async (tx) => {
          await tx.$queryRaw`SELECT pg_advisory_xact_lock(1346454343)::text`;
          const existingProjects = await tx.project.findMany({
            where: { code: { startsWith: "CA-" } },
            select: { code: true, clientName: true },
            orderBy: { createdAt: "asc" },
          });
          const code = nextProjectCode(existingProjects, input.clientName ?? null);
          const p = await tx.project.create({
            data: { ...projectFields(input), code, createdById: user.id, updatedById: user.id },
            select: { id: true },
          });
          await writeAudit(tx, user.id, { action: "project.create", entity: "Project", entityId: p.id, changes: { ...input, code } });
          return load(tx, p.id);
        });
      } catch (e) {
        if (isUnique(e)) throw fail("A project with this code already exists", "BAD_USER_INPUT");
        throw e;
      }
    },

    updateProject: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      const user = requireAuth(ctx);
      requirePrivileged(user.role);
      const { id, input } = parseInput(updateArgs, args);
      try {
        return await ctx.prisma.$transaction(async (tx) => {
          const existing = await tx.project.findUnique({ where: { id }, select: { id: true } });
          if (!existing) throw fail("Project not found", "NOT_FOUND");
          await tx.project.update({ where: { id }, data: { ...projectFields(input), updatedById: user.id } });
          await writeAudit(tx, user.id, { action: "project.update", entity: "Project", entityId: id, changes: input });
          return load(tx, id);
        });
      } catch (e) {
        if (isUnique(e)) throw fail("A project with this code already exists", "BAD_USER_INPUT");
        throw e;
      }
    },

    setProjectStatus: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      const user = requireAuth(ctx);
      requirePrivileged(user.role);
      const { id, status } = parseInput(statusArgs, args);
      return ctx.prisma.$transaction(async (tx) => {
        const res = await tx.project.updateMany({ where: { id }, data: { status, updatedById: user.id } });
        if (res.count !== 1) throw fail("Project not found", "NOT_FOUND");
        await writeAudit(tx, user.id, { action: "project.set_status", entity: "Project", entityId: id, changes: { status } });
        return load(tx, id);
      });
    },

    // add a member, or change an existing member's role (MANAGER = project manager)
    setProjectMember: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      const user = requireAuth(ctx);
      const { projectId, employeeId, role } = parseInput(memberArgs, args);
      await requireManage(ctx, user.role, projectId);
      return ctx.prisma.$transaction(async (tx) => {
        const [project, emp] = await Promise.all([
          tx.project.findUnique({ where: { id: projectId }, select: { id: true, name: true } }),
          tx.employee.findUnique({ where: { id: employeeId }, select: { status: true } }),
        ]);
        if (!project) throw fail("Project not found", "NOT_FOUND");
        if (!emp || emp.status === "EXITED") throw fail("Employee not found or has exited", "BAD_USER_INPUT");

        const previous = config.projectMembershipNotifications
          ? await tx.projectMember.findUnique({ where: { projectId_employeeId: { projectId, employeeId } }, select: { role: true } })
          : null;
        const member = await tx.projectMember.upsert({
          where: { projectId_employeeId: { projectId, employeeId } },
          create: { projectId, employeeId, role: role ?? "MEMBER" },
          update: role ? { role } : {},
        });
        await touch(tx, projectId, user.id);
        await writeAudit(tx, user.id, {
          action: "project.member_set", entity: "Project", entityId: projectId,
          changes: { employeeId, role: role ?? "MEMBER" },
        });
        if (config.projectMembershipNotifications && (!previous || previous.role !== member.role)) {
          await notify(tx, {
            recipientIds: [employeeId],
            actorEmployeeId: await ctx.getViewerEmployeeId(),
            type: previous ? "PROJECT_ROLE_CHANGED" : "PROJECT_ASSIGNED",
            title: previous ? "Project role changed" : "Project assignment",
            body: previous
              ? `Your role on ${project.name} is now ${member.role.toLowerCase()}.`
              : `You were assigned to ${project.name} as ${member.role.toLowerCase()}.`,
            entity: "Project",
            entityId: projectId,
            link: "/me/timesheet/projects-allocated",
          });
        }
        return load(tx, projectId);
      });
    },

    removeProjectMember: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      const user = requireAuth(ctx);
      const { projectId, employeeId } = parseInput(removeArgs, args);
      await requireManage(ctx, user.role, projectId);
      return ctx.prisma.$transaction(async (tx) => {
        const removed = await tx.projectMember.deleteMany({ where: { projectId, employeeId } });
        await touch(tx, projectId, user.id);
        await writeAudit(tx, user.id, { action: "project.member_remove", entity: "Project", entityId: projectId, changes: { employeeId } });
        if (config.projectMembershipNotifications && removed.count > 0) {
          const project = await tx.project.findUniqueOrThrow({ where: { id: projectId }, select: { name: true } });
          await notify(tx, {
            recipientIds: [employeeId],
            actorEmployeeId: await ctx.getViewerEmployeeId(),
            type: "PROJECT_REMOVED",
            title: "Removed from project",
            body: `You were removed from ${project.name}.`,
            entity: "Project",
            entityId: projectId,
            link: "/me/timesheet/projects-allocated",
          });
        }
        return load(tx, projectId);
      });
    },

    // task code = <project code>-<n>, generated here
    createProjectTask: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      const user = requireAuth(ctx);
      const { projectId, input } = parseInput(createTaskArgs, args);
      await requireManage(ctx, user.role, projectId);
      try {
        return await ctx.prisma.$transaction(async (tx) => {
          const project = await tx.project.findUnique({
            where: { id: projectId },
            select: { code: true, _count: { select: { tasks: true } } },
          });
          if (!project) throw fail("Project not found", "NOT_FOUND");
          const task = await tx.projectTask.create({
            data: {
              projectId,
              code: `${project.code}-${project._count.tasks + 1}`,
              name: input.name,
              kind: input.kind ?? "BILLABLE",
              createdById: user.id,
              updatedById: user.id,
            },
          });
          await touch(tx, projectId, user.id);
          await writeAudit(tx, user.id, { action: "project.task_create", entity: "ProjectTask", entityId: task.id, changes: { ...input, code: task.code } });
          return load(tx, projectId);
        });
      } catch (e) {
        if (isUnique(e)) throw fail("A task with this name already exists, or one was just created. Try again", "BAD_USER_INPUT");
        throw e;
      }
    },

    updateProjectTask: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      const user = requireAuth(ctx);
      const { id, input } = parseInput(updateTaskArgs, args);
      try {
        return await ctx.prisma.$transaction(async (tx) => {
          const task = await tx.projectTask.findUnique({ where: { id }, select: { projectId: true, kind: true } });
          if (!task) throw fail("Task not found", "NOT_FOUND");
          await requireManage(ctx, user.role, task.projectId);

          // kind decides who can approve, so it can't change once time is logged
          if (input.kind && input.kind !== task.kind && (await tx.timesheetEntry.count({ where: { taskId: id } })) > 0) {
            throw fail("Task kind can't change once time has been logged", "BAD_USER_INPUT");
          }
          await tx.projectTask.update({ where: { id }, data: { name: input.name, updatedById: user.id, ...(input.kind && { kind: input.kind }) } });
          await touch(tx, task.projectId, user.id);
          await writeAudit(tx, user.id, { action: "project.task_update", entity: "ProjectTask", entityId: id, changes: input });
          return load(tx, task.projectId);
        });
      } catch (e) {
        if (isUnique(e)) throw fail("A task with this name already exists", "BAD_USER_INPUT");
        throw e;
      }
    },

    setProjectTaskActive: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      const user = requireAuth(ctx);
      const { id, isActive } = parseInput(taskActiveArgs, args);
      return ctx.prisma.$transaction(async (tx) => {
        const task = await tx.projectTask.findUnique({ where: { id }, select: { projectId: true } });
        if (!task) throw fail("Task not found", "NOT_FOUND");
        await requireManage(ctx, user.role, task.projectId);
        await tx.projectTask.update({ where: { id }, data: { isActive, updatedById: user.id } });
        await touch(tx, task.projectId, user.id);
        await writeAudit(tx, user.id, { action: "project.task_set_active", entity: "ProjectTask", entityId: id, changes: { isActive } });
        return load(tx, task.projectId);
      });
    },
  },
};