import { z } from "zod";
import { GraphQLError } from "graphql";
import type { Prisma, Role } from "@prisma/client";
import type { GraphQLContext } from "../../context";
import { pageInput } from "../../../utils/validation";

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
  status: z.enum(["ACTIVE", "ON_NOTICE", "EXITED"]).nullish(),
  employmentType: z.enum(["FULL_TIME", "PART_TIME", "CONTRACT", "INTERN"]).nullish(),
  sortBy: z.enum(["NAME", "CODE", "JOINED_AT"]).nullish(),
  sortDir: z.enum(["ASC", "DESC"]).nullish(),
});

const optionalEmployeeArgs = z.object({ employeeId: idStr.nullish() });
const reportsArgs = pageInput.extend({ employeeId: idStr.nullish() });
const cardArgs = z.object({ employeeId: idStr });
const treeArgs = z.object({ rootId: idStr.nullish(), depth: z.number().int().min(1).max(3).nullish() });

const directorySelect = {
  id: true, employeeCode: true, firstName: true, lastName: true, phone: true,
  status: true, employmentType: true, joinedAt: true, managerId: true,
  user: { select: { email: true } },
  designation: { select: { title: true } },
  department: { select: { name: true } },
  team: { select: { name: true } },
  location: { select: { name: true } },
  manager: {
    select: { id: true, employeeCode: true, firstName: true, lastName: true, designation: { select: { title: true } } },
  },
  _count: { select: { reports: { where: { status: { not: "EXITED" } } } } },
} satisfies Prisma.EmployeeSelect;

type DirRow = Prisma.EmployeeGetPayload<{ select: typeof directorySelect }>;

const fullName = (p: { firstName: string; lastName: string }) => `${p.firstName} ${p.lastName}`.trim();

const toDirectoryEmployee = (e: DirRow, showPhone: boolean) => ({
  id: e.id,
  employeeCode: e.employeeCode,
  firstName: e.firstName,
  lastName: e.lastName,
  fullName: fullName(e),
  workEmail: e.user.email,
  phone: showPhone ? e.phone : null,
  designation: e.designation.title,
  department: e.department.name,
  team: e.team?.name ?? null,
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


