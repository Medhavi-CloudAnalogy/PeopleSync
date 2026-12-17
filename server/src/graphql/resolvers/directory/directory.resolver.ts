import { z } from "zod";
import { GraphQLError } from "graphql";
import type { Prisma, Role } from "@prisma/client";
import type { GraphQLContext } from "../../context";
import type { Resolvers } from "../../generated/types";
import { requireAuth } from "../../../utils/guards";
import { parseInput, pageInput } from "../../../utils/validation";
import { walkUp } from "../../../utils/hierarchy";
import { profilePhotoUrl } from "../../../utils/profile-photo-storage";

const PRIVILEGED: Role[] = ["SUPER_ADMIN", "ADMIN", "HR"];

const fail = (message: string, code: "BAD_USER_INPUT" | "FORBIDDEN" | "NOT_FOUND") => {
  throw new GraphQLError(message, { extensions: { code } });
};
const idStr = z.string().min(1).max(50);
const directoryArgs = pageInput.extend({
  departmentId: idStr.nullish(),
  designationId: idStr.nullish(),
  locationId: idStr.nullish(),
  teamId: idStr.nullish(),
  managerId: idStr.nullish(),
  businessUnitId: idStr.nullish(),
  costCentreId: idStr.nullish(),
  status: z.enum(["ACTIVE", "ON_NOTICE", "EXITED"]).nullish(),
  employmentType: z.enum(["FULL_TIME", "PART_TIME", "CONTRACT", "INTERN"]).nullish(),
  sortBy: z.enum(["NAME", "CODE", "JOINED_AT"]).nullish(),
  sortDir: z.enum(["ASC", "DESC"]).nullish(),
});

const optionalEmployeeArgs = z.object({ employeeId: idStr.nullish() });
const reportsArgs = pageInput.extend({ employeeId: idStr.nullish() });
const cardArgs = z.object({ employeeId: idStr });
const treeArgs = z.object({
  rootId: idStr.nullish(),
  depth: z.number().int().min(1).max(3).nullish(),
  departmentId: idStr.nullish(),
  locationId: idStr.nullish(),
  teamId: idStr.nullish(),
});

const directorySelect = {
  id: true, employeeCode: true, firstName: true, lastName: true, phone: true,
  profilePhotoKey: true,
  status: true, employmentType: true, joinedAt: true, managerId: true,
  user: { select: { email: true } },
  designation: { select: { title: true } },
  department: { select: { name: true } },
  team: { select: { name: true } },
  businessUnit: { select: { name: true } },
  costCentre: { select: { name: true } },
  location: { select: { name: true } },
  manager: {
    select: { id: true, employeeCode: true, firstName: true, lastName: true, designation: { select: { title: true } } },
  },
  secondaryManager: {
    select: { id: true, employeeCode: true, firstName: true, lastName: true, designation: { select: { title: true } } },
  },
  _count: {
    select: {
      reports: {
        where: {
          status: { not: "EXITED" },
          user: { is: { role: { not: "SUPER_ADMIN" } } },
        },
      },
    },
  },
} satisfies Prisma.EmployeeSelect;

type DirRow = Prisma.EmployeeGetPayload<{ select: typeof directorySelect }>;

const fullName = (p: { firstName: string; lastName: string }) => `${p.firstName} ${p.lastName}`.trim();

const toDirectoryEmployee = (e: DirRow, showPhone: boolean) => ({
  id: e.id,
  employeeCode: e.employeeCode,
  firstName: e.firstName,
  lastName: e.lastName,
  fullName: fullName(e),
  profilePhotoKey: e.profilePhotoKey,
  workEmail: e.user.email,
  phone: showPhone ? e.phone : null,
  designation: e.designation.title,
  department: e.department.name,
  team: e.team?.name ?? null,
  businessUnit: e.businessUnit?.name ?? null,
  costCentre: e.costCentre?.name ?? null,
  location: e.location.name,
  employmentType: e.employmentType,
  status: e.status,
  joinedAt: e.joinedAt.toISOString().slice(0, 10),
  manager: e.manager
    ? {
      id: e.manager.id,
      employeeCode: e.manager.employeeCode,
      firstName: e.manager.firstName,
      lastName: e.manager.lastName,
      fullName: fullName(e.manager),
      designation: e.manager.designation.title,
    }
    : null,
  secondaryManager: e.secondaryManager
    ? {
      id: e.secondaryManager.id,
      employeeCode: e.secondaryManager.employeeCode,
      firstName: e.secondaryManager.firstName,
      lastName: e.secondaryManager.lastName,
      fullName: fullName(e.secondaryManager),
      designation: e.secondaryManager.designation.title,
    }
    : null,
  reportsCount: e._count.reports,
});

const searchWhere = (search: string): Prisma.EmployeeWhereInput => ({
  AND: search
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 5)
    .map((t) => ({
      OR: [
        { firstName: { contains: t, mode: "insensitive" as const } },
        { lastName: { contains: t, mode: "insensitive" as const } },
        { employeeCode: { contains: t, mode: "insensitive" as const } },
        { user: { email: { contains: t, mode: "insensitive" as const } } },
        { designation: { title: { contains: t, mode: "insensitive" as const } } },
        { department: { name: { contains: t, mode: "insensitive" as const } } },
        { team: { name: { contains: t, mode: "insensitive" as const } } },
        { businessUnit: { name: { contains: t, mode: "insensitive" as const } } },
        { costCentre: { name: { contains: t, mode: "insensitive" as const } } },
      ],
    })),
});

// the id tie-break keeps pages stable when names repeat
const orderByFor = (
  sortBy?: "NAME" | "CODE" | "JOINED_AT" | null,
  sortDir?: "ASC" | "DESC" | null,
): Prisma.EmployeeOrderByWithRelationInput[] => {
  const dir: Prisma.SortOrder = sortDir === "DESC" ? "desc" : "asc";
  const primary: Prisma.EmployeeOrderByWithRelationInput[] =
    sortBy === "CODE" ? [{ employeeCode: dir }]
      : sortBy === "JOINED_AT" ? [{ joinedAt: dir }]
        : [{ firstName: dir }, { lastName: dir }];
  return [...primary, { id: "asc" }];
};
const nameOrder = orderByFor();


// phone numbers are visible to HR roles, the person, their manager and their direct reports
async function viewerContext(ctx: GraphQLContext, role: Role) {
  const privileged = PRIVILEGED.includes(role);
  const viewerId = await ctx.getViewerEmployeeId();
  const me = viewerId
    ? await ctx.prisma.employee.findUnique({ where: { id: viewerId }, select: { managerId: true } })
    : null;
  const canSeePhone = (e: { id: string; managerId: string | null }) =>
    privileged || e.id === viewerId || e.managerId === viewerId || e.id === me?.managerId;
  return { privileged, viewerId, canSeePhone };
}

async function pagedPeople(ctx: GraphQLContext, where: Prisma.EmployeeWhereInput, orderBy: Prisma.EmployeeOrderByWithRelationInput[], page: number, pageSize: number, canSeePhone: (e: DirRow) => boolean) {
  const [rows, total] = await ctx.prisma.$transaction([
    ctx.prisma.employee.findMany({ where, select: directorySelect, orderBy, skip: (page - 1) * pageSize, take: pageSize }),
    ctx.prisma.employee.count({ where }),
  ]);
  return { items: rows.map((r) => toDirectoryEmployee(r, canSeePhone(r))), total, page, pageSize };
}

type OrgNode = { employee: ReturnType<typeof toDirectoryEmployee>; reportsCount: number; children: OrgNode[] };

export const directoryResolvers = {
  DirectoryEmployee: {
    profilePhotoUrl: (employee: { id: string; profilePhotoKey?: string | null }) => profilePhotoUrl(employee.profilePhotoKey),
  },
  Query: {
    employeeDirectory: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      const user = requireAuth(ctx);
      const f = parseInput(directoryArgs, args);
      const v = await viewerContext(ctx, user.role);
      if (f.status === "EXITED" && !v.privileged) {
        throw fail("Only HR can list former employees", "FORBIDDEN");
      }
      const where: Prisma.EmployeeWhereInput = {
        AND: [
          { status: f.status ?? { not: "EXITED" } },
          ...(f.departmentId ? [{ departmentId: f.departmentId }] : []),
          ...(f.designationId ? [{ designationId: f.designationId }] : []),
          ...(f.locationId ? [{ locationId: f.locationId }] : []),
          ...(f.teamId ? [{ teamId: f.teamId }] : []),
          ...(f.managerId ? [{ managerId: f.managerId }] : []),
          ...(f.businessUnitId ? [{ businessUnitId: f.businessUnitId }] : []),
          ...(f.costCentreId ? [{ costCentreId: f.costCentreId }] : []),
          ...(f.employmentType ? [{ employmentType: f.employmentType }] : []),
          ...(f.search ? [searchWhere(f.search)] : []),
        ]
      };
      return pagedPeople(ctx, where, orderByFor(f.sortBy, f.sortDir), f.page, f.pageSize, v.canSeePhone);
    },
    employeeCard: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      const user = requireAuth(ctx);
      const { employeeId } = parseInput(cardArgs, args);
      const v = await viewerContext(ctx, user.role);
      const row = await ctx.prisma.employee.findUnique({ where: { id: employeeId }, select: directorySelect });
      if (!row || (row.status === "EXITED" && !v.privileged)) return null;
      return toDirectoryEmployee(row, v.canSeePhone(row));
    },

    myManager: async (_: unknown, __: unknown, ctx: GraphQLContext) => {
      const user = requireAuth(ctx);
      const v = await viewerContext(ctx, user.role);
      if (!v.viewerId) return null;
      const me = await ctx.prisma.employee.findUnique({ where: { id: v.viewerId }, select: { managerId: true } });
      if (!me?.managerId) return null;
      let managerId: string | null = me.managerId;
      let manager: DirRow | null = null;
      const seen = new Set<string>();
      while (managerId && !seen.has(managerId)) {
        seen.add(managerId);
        const candidate: DirRow | null = await ctx.prisma.employee.findUnique({ where: { id: managerId }, select: directorySelect });
        if (!candidate) break;
        if (candidate.status !== "EXITED") {
          manager = candidate;
          break;
        }
        managerId = candidate.managerId;
      }
      return manager ? toDirectoryEmployee(manager, true) : null;

    },

    reportingChain: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      const user = requireAuth(ctx);
      const { employeeId } = parseInput(optionalEmployeeArgs, args);
      const v = await viewerContext(ctx, user.role);
      const startId = employeeId ?? v.viewerId;
      if (!startId) throw fail("No employee profile is linked to this account", "FORBIDDEN");
      const start = await ctx.prisma.employee.findUnique({ where: { id: startId }, select: { managerId: true, status: true } });
      if (!start || (start.status === "EXITED" && !v.privileged)) throw fail("Employee not found", "NOT_FOUND");

      const chain = await walkUp(start.managerId, (id) =>
        ctx.prisma.employee.findUnique({ where: { id }, select: directorySelect }),
      );
      return chain.filter((e) => e.status !== "EXITED").map((e) => toDirectoryEmployee(e, v.canSeePhone(e)));
    },

    directReports: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      const user = requireAuth(ctx);
      const { employeeId, page, pageSize, search } = parseInput(reportsArgs, args);
      const v = await viewerContext(ctx, user.role);
      const managerId = employeeId ?? v.viewerId;
      if (!managerId) throw fail("No employee profile is linked to this account", "FORBIDDEN");
      if (!v.privileged && managerId !== v.viewerId) {
        const related = await ctx.prisma.employee.findFirst({ where: { id: managerId, managerId: v.viewerId } });
        if (!related) throw fail("You may only view direct reports in your reporting relationships", "FORBIDDEN");
      }

      const where: Prisma.EmployeeWhereInput = {
        AND: [{ managerId, status: { not: "EXITED" } }, ...(search ? [searchWhere(search)] : [])],
      };
      return pagedPeople(ctx, where, nameOrder, page, pageSize, v.canSeePhone);
    },

    // Lazy tree: one query per level (never one per person). The UI expands a node by
    // calling orgTree(rootId: node, depth: 1) when `reportsCount > 0` and `children` is empty.

    orgTree: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      const user = requireAuth(ctx);
      const { rootId, depth, departmentId, locationId, teamId } = parseInput(treeArgs, args);
      const v = await viewerContext(ctx, user.role);
      const active: Prisma.EmployeeWhereInput = {
        status: { not: "EXITED" },
        user: { is: { role: { not: "SUPER_ADMIN" } } },
        ...(departmentId && { departmentId }),
        ...(locationId && { locationId }),
        ...(teamId && { teamId }),
      };

      const scoped = !!(departmentId || locationId || teamId);
      const roots = await ctx.prisma.employee.findMany({
        where: rootId ? { id: rootId, ...active } : scoped ? active : {
          ...active,
          OR: [{ managerId: null }, { manager: { status: "EXITED" } }],
        },
        select: directorySelect,
        orderBy: nameOrder,
      });
      if (rootId && !roots.length) throw fail("Employee not found", "NOT_FOUND");
      const toNode = (row: DirRow): OrgNode => ({
        employee: toDirectoryEmployee(row, v.canSeePhone(row)),
        reportsCount: row._count.reports,
        children: [],
      });
      const rootNodes = roots.map(toNode);
      const scopedRootNodes = rootId || !scoped
        ? rootNodes
        : rootNodes.filter((node) => !node.employee.manager || !rootNodes.some((candidate) => candidate.employee.id === node.employee.manager?.id));
      const byId = new Map(rootNodes.map((n) => [n.employee.id, n]));

      let level = scopedRootNodes;
      for (let d = 0; d < (depth ?? 1) && level.length; d++) {
        const parentIds = level.filter((n) => n.reportsCount > 0).map((n) => n.employee.id);
        if (!parentIds.length) break;
        const kids = await ctx.prisma.employee.findMany({
          where: { managerId: { in: parentIds }, ...active },
          select: directorySelect,
          orderBy: nameOrder,
        });
        const next: OrgNode[] = [];
        for (const kid of kids) {
          const node = toNode(kid);
          byId.get(kid.managerId!)?.children.push(node);
          byId.set(kid.id, node);
          next.push(node);
        }
        level = next;
      }
      return scopedRootNodes;
    },
  },
} satisfies Resolvers;
