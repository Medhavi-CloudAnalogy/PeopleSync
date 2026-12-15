import { GraphQLError } from "graphql";
import type { Prisma } from "@prisma/client";
import { z } from "zod";
import type { GraphQLContext } from "../../context";
import type { Resolvers } from "../../generated/types";
import { requireAuth, requireRole } from "../../../utils/guards";
import { assertNoManagerCycle } from "../../../utils/cycles";
import { writeAudit } from "../../../utils/audit";
import { pageInput, parseInput } from "../../../utils/validation";

const ORG_ROLES = ["SUPER_ADMIN", "ADMIN", "HR"] as const;
const id = z.string().min(1).max(50);
const optionalId = id.nullish();
const optionalText = z.string().trim().max(500).nullish().transform((value) => value || null);
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((value) => !Number.isNaN(Date.parse(value)));
const listInput = pageInput.extend({
  isActive: z.boolean().nullish(),
  sort: z.enum(["name_asc", "name_desc", "created_desc"]).nullish(),
});
const unitInput = z.object({ id, name: z.string().trim().min(2).max(100), code: z.string().trim().min(2).max(30) });
const createUnitInput = unitInput.omit({ id: true });
const assignmentInput = z.object({
  employeeId: id,
  departmentId: optionalId,
  designationId: optionalId,
  locationId: optionalId,
  teamId: optionalId,
  managerId: optionalId,
  secondaryManagerId: optionalId,
  costCentreId: optionalId,
  businessUnitId: optionalId,
  effectiveAt: date.nullish(),
  reason: optionalText,
});
const managerInput = z.object({
  employeeId: id,
  managerId: optionalId,
  secondaryManagerId: optionalId,
  effectiveAt: date.nullish(),
  reason: optionalText,
});

const badInput = (message: string) =>
  new GraphQLError(message, { extensions: { code: "BAD_USER_INPUT" } });
const uniqueInput = (message: string) => new GraphQLError(message, { extensions: { code: "BAD_USER_INPUT" } });
const forbidden = () => new GraphQLError("Forbidden", { extensions: { code: "FORBIDDEN" } });
const asDate = (value?: string | null) => value ? new Date(`${value}T00:00:00.000Z`) : new Date();
const order = (sort?: "name_asc" | "name_desc" | "created_desc" | null) =>
  sort === "created_desc" ? [{ createdAt: "desc" as const }] : [{ name: sort === "name_desc" ? "desc" as const : "asc" as const }];

const historyFieldMeta = {
  departmentId: { eventType: "DEPARTMENT_CHANGED", title: "Department changed", label: "department" },
  designationId: { eventType: "JOB_TITLE_CHANGED", title: "Job title changed", label: "job title" },
  locationId: { eventType: "LOCATION_CHANGED", title: "Location changed", label: "location" },
  teamId: { eventType: "TEAM_CHANGED", title: "Team changed", label: "team" },
  managerId: { eventType: "REPORTING_MANAGER_CHANGED", title: "Reporting manager changed", label: "reporting manager" },
  secondaryManagerId: { eventType: "SECONDARY_MANAGER_CHANGED", title: "Secondary manager changed", label: "secondary manager" },
  costCentreId: { eventType: "COST_CENTRE_CHANGED", title: "Cost centre changed", label: "cost centre" },
  businessUnitId: { eventType: "BUSINESS_UNIT_CHANGED", title: "Business unit changed", label: "business unit" },
} as const;

type HistoryField = keyof typeof historyFieldMeta;

type TimelineEntry = {
  id: string;
  employeeId: string;
  field: string;
  oldValue: string | null;
  newValue: string | null;
  effectiveAt: string;
  reason: string | null;
  changedBy: string;
  createdAt: string;
  eventType: string;
  title: string;
  description: string;
};

const ordinal = (value: number) => {
  const mod100 = value % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${value}th`;
  return `${value}${value % 10 === 1 ? "st" : value % 10 === 2 ? "nd" : value % 10 === 3 ? "rd" : "th"}`;
};

const historyDescription = (label: string, oldValue: string | null, newValue: string | null) => {
  if (oldValue && newValue) return `${oldValue} → ${newValue}`;
  if (newValue) return `Assigned to ${newValue}`;
  if (oldValue) return `Removed from ${oldValue}`;
  return `${label} updated`;
};

async function applyAssignments(
  tx: Prisma.TransactionClient,
  actorId: string,
  input: z.infer<typeof assignmentInput>,
) {
  const employee = await tx.employee.findUnique({
    where: { id: input.employeeId },
    select: {
      id: true,
      status: true,
      departmentId: true,
      designationId: true,
      locationId: true,
      teamId: true,
      managerId: true,
      secondaryManagerId: true,
      costCentreId: true,
      businessUnitId: true,
    },
  });
  if (!employee) throw badInput("Employee not found");
  if (employee.status === "EXITED") throw badInput("Cannot change organizational assignments for an exited employee");

  const departmentId = input.departmentId ?? employee.departmentId;
  if (input.departmentId === null || input.designationId === null || input.locationId === null) {
    throw badInput("Department, designation and location assignments are required");
  }
  const [department, designation, location, team, costCentre, businessUnit, manager, secondaryManager] = await Promise.all([
    input.departmentId !== undefined ? tx.department.findFirst({ where: { id: input.departmentId ?? departmentId, isActive: true } }) : Promise.resolve(employee),
    input.designationId !== undefined ? tx.designation.findFirst({ where: { id: input.designationId ?? employee.designationId, isActive: true } }) : Promise.resolve(employee),
    input.locationId !== undefined ? tx.location.findFirst({ where: { id: input.locationId ?? employee.locationId, isActive: true } }) : Promise.resolve(employee),
    input.teamId ? tx.team.findFirst({ where: { id: input.teamId, departmentId, isActive: true } }) : Promise.resolve(null),
    input.costCentreId ? tx.costCentre.findFirst({ where: { id: input.costCentreId, isActive: true } }) : Promise.resolve(null),
    input.businessUnitId ? tx.businessUnit.findFirst({ where: { id: input.businessUnitId, isActive: true } }) : Promise.resolve(null),
    input.managerId ? tx.employee.findFirst({ where: { id: input.managerId, status: { not: "EXITED" } } }) : Promise.resolve(null),
    input.secondaryManagerId
      ? tx.employee.findFirst({ where: { id: input.secondaryManagerId, status: { not: "EXITED" } } })
      : Promise.resolve(null),
  ]);
  if (!department) throw badInput("Department not found or inactive");
  if (!designation) throw badInput("Designation not found or inactive");
  if (!location) throw badInput("Location not found or inactive");
  if (input.teamId && !team) throw badInput("Team not found in the selected department");
  if (input.costCentreId && !costCentre) throw badInput("Cost centre not found or inactive");
  if (input.businessUnitId && !businessUnit) throw badInput("Business unit not found or inactive");
  if (input.managerId === input.employeeId || input.secondaryManagerId === input.employeeId) {
    throw badInput("An employee cannot report to themselves");
  }
  if (input.managerId && !manager) throw badInput("Reporting manager not found");
  if (input.secondaryManagerId && !secondaryManager) throw badInput("Secondary manager not found");
  if (input.managerId) await assertNoManagerCycle(tx, employee.id, input.managerId);
  if (input.secondaryManagerId && input.managerId === input.secondaryManagerId) {
    throw badInput("Primary and secondary managers must be different");
  }

  const fields = [
    ["departmentId", input.departmentId],
    ["designationId", input.designationId],
    ["locationId", input.locationId],
    ["teamId", input.teamId === undefined && input.departmentId && input.departmentId !== employee.departmentId ? null : input.teamId],
    ["managerId", input.managerId],
    ["secondaryManagerId", input.secondaryManagerId],
    ["costCentreId", input.costCentreId],
    ["businessUnitId", input.businessUnitId],
  ] as const;
  const effectiveAt = asDate(input.effectiveAt);
  const data: Prisma.EmployeeUpdateInput = {};
  const history: Prisma.EmployeeOrganizationHistoryCreateManyInput[] = [];
  for (const [field, value] of fields) {
    if (value === undefined) continue;
    const oldValue = employee[field];
    if (oldValue === value) continue;
    switch (field) {
      case "departmentId": data.department = { connect: { id: value! } }; break;
      case "designationId": data.designation = { connect: { id: value! } }; break;
      case "locationId": data.location = { connect: { id: value! } }; break;
      case "teamId": data.team = value ? { connect: { id: value } } : { disconnect: true }; break;
      case "managerId": data.manager = value ? { connect: { id: value } } : { disconnect: true }; break;
      case "secondaryManagerId": data.secondaryManager = value ? { connect: { id: value } } : { disconnect: true }; break;
      case "costCentreId": data.costCentre = value ? { connect: { id: value } } : { disconnect: true }; break;
      case "businessUnitId": data.businessUnit = value ? { connect: { id: value } } : { disconnect: true }; break;
    }
    history.push({ employeeId: employee.id, field, oldValue, newValue: value, effectiveAt, reason: input.reason, changedById: actorId });
  }
  if (!history.length) throw badInput("No organizational assignment changes were supplied");

  const updated = await tx.employee.update({ where: { id: employee.id }, data });
  await tx.employeeOrganizationHistory.createMany({ data: history });
  await writeAudit(tx, actorId, {
    action: "employee.organization_change",
    entity: "Employee",
    entityId: employee.id,
    changes: { fields: history.map((entry) => entry.field), effectiveAt: effectiveAt.toISOString().slice(0, 10), reason: input.reason },
  });
  return updated;
}

async function activeUnit(
  entity: "Department" | "Designation" | "Location" | "Team" | "CostCentre" | "BusinessUnit",
  idValue: string,
  isActive: boolean,
  ctx: GraphQLContext,
  actorId: string,
) {
  const findExisting = () => {
    switch (entity) {
      case "Department": return ctx.prisma.department.findUnique({ where: { id: idValue } });
      case "Designation": return ctx.prisma.designation.findUnique({ where: { id: idValue } });
      case "Location": return ctx.prisma.location.findUnique({ where: { id: idValue } });
      case "Team": return ctx.prisma.team.findUnique({ where: { id: idValue } });
      case "CostCentre": return ctx.prisma.costCentre.findUnique({ where: { id: idValue } });
      case "BusinessUnit": return ctx.prisma.businessUnit.findUnique({ where: { id: idValue } });
    }
  };
  const existing = await findExisting();
  if (!existing) throw badInput(`${entity} not found`);
  if (!isActive) {
    if (entity === "Department") {
      const activeChildren = await ctx.prisma.department.count({ where: { parentId: idValue, isActive: true } });
      if (activeChildren) throw badInput("Deactivate or move active sub-departments before deactivating this department");
    }
    const assigned = await ctx.prisma.employee.count({
      where: {
        status: { not: "EXITED" },
        ...(entity === "Department" ? { departmentId: idValue } :
          entity === "Designation" ? { designationId: idValue } :
            entity === "Location" ? { locationId: idValue } :
              entity === "Team" ? { teamId: idValue } :
                entity === "CostCentre" ? { costCentreId: idValue } : { businessUnitId: idValue }),
      },
    });
    if (assigned) throw badInput(`Cannot deactivate ${entity.toLowerCase()} while ${assigned} active employee assignments use it`);
  }
  await ctx.prisma.$transaction(async (tx) => {
    switch (entity) {
      case "Department": await tx.department.update({ where: { id: idValue }, data: { isActive } }); break;
      case "Designation": await tx.designation.update({ where: { id: idValue }, data: { isActive } }); break;
      case "Location": await tx.location.update({ where: { id: idValue }, data: { isActive } }); break;
      case "Team": await tx.team.update({ where: { id: idValue }, data: { isActive } }); break;
      case "CostCentre": await tx.costCentre.update({ where: { id: idValue }, data: { isActive } }); break;
      case "BusinessUnit": await tx.businessUnit.update({ where: { id: idValue }, data: { isActive } }); break;
    }
    await writeAudit(tx, actorId, {
      action: `${entity.toLowerCase()}.status_change`, entity, entityId: idValue,
      changes: { isActive: { from: existing.isActive, to: isActive } },
    });
  });
  return true;
}

const employeeReturn = {
  user: { select: { email: true, role: true } },
  department: true, designation: true, location: true, team: true, costCentre: true, businessUnit: true,
  manager: { select: { id: true, employeeCode: true, firstName: true, lastName: true } },
} satisfies Prisma.EmployeeInclude;

export const organizationManagementResolvers = {
  Department: {
    employeeCount: (department: { _count?: { employees?: number }; id: string }, _: unknown, ctx: GraphQLContext) =>
      department._count?.employees ?? ctx.prisma.employee.count({ where: { departmentId: department.id, status: { not: "EXITED" } } }),
    children: (department: { children?: unknown[]; id: string }, _: unknown, ctx: GraphQLContext) =>
      department.children ?? ctx.prisma.department.findMany({ where: { parentId: department.id, isActive: true }, orderBy: { name: "asc" } }),
  },
  Designation: {
    employeeCount: (row: { _count?: { employees?: number }; id: string }, _: unknown, ctx: GraphQLContext) =>
      row._count?.employees ?? ctx.prisma.employee.count({ where: { designationId: row.id, status: { not: "EXITED" } } }),
  },
  Location: {
    employeeCount: (row: { _count?: { employees?: number }; id: string }, _: unknown, ctx: GraphQLContext) =>
      row._count?.employees ?? ctx.prisma.employee.count({ where: { locationId: row.id, status: { not: "EXITED" } } }),
  },
  Team: {
    employeeCount: (row: { _count?: { employees?: number }; id: string }, _: unknown, ctx: GraphQLContext) =>
      row._count?.employees ?? ctx.prisma.employee.count({ where: { teamId: row.id, status: { not: "EXITED" } } }),
  },
  CostCentre: {
    employeeCount: (row: { _count?: { employees?: number }; id: string }, _: unknown, ctx: GraphQLContext) =>
      row._count?.employees ?? ctx.prisma.employee.count({ where: { costCentreId: row.id, status: { not: "EXITED" } } }),
  },
  BusinessUnit: {
    employeeCount: (row: { _count?: { employees?: number }; id: string }, _: unknown, ctx: GraphQLContext) =>
      row._count?.employees ?? ctx.prisma.employee.count({ where: { businessUnitId: row.id, status: { not: "EXITED" } } }),
  },
  Query: {
    costCentres: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      requireAuth(ctx);
      const input = parseInput(listInput, args);
      const where: Prisma.CostCentreWhereInput = {
        isActive: input.isActive ?? true,
        ...(input.search && { OR: [{ name: { contains: input.search, mode: "insensitive" } }, { code: { contains: input.search, mode: "insensitive" } }] }),
      };
      const [items, total] = await ctx.prisma.$transaction([
        ctx.prisma.costCentre.findMany({ where, orderBy: order(input.sort), skip: (input.page - 1) * input.pageSize, take: input.pageSize }),
        ctx.prisma.costCentre.count({ where }),
      ]);
      return { items, total, page: input.page, pageSize: input.pageSize };
    },
    businessUnits: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      requireAuth(ctx);
      const input = parseInput(listInput, args);
      const where: Prisma.BusinessUnitWhereInput = {
        isActive: input.isActive ?? true,
        ...(input.search && { OR: [{ name: { contains: input.search, mode: "insensitive" } }, { code: { contains: input.search, mode: "insensitive" } }] }),
      };
      const [items, total] = await ctx.prisma.$transaction([
        ctx.prisma.businessUnit.findMany({ where, orderBy: order(input.sort), skip: (input.page - 1) * input.pageSize, take: input.pageSize }),
        ctx.prisma.businessUnit.count({ where }),
      ]);
      return { items, total, page: input.page, pageSize: input.pageSize };
    },
    employeeOrganizationHistory: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      const user = requireAuth(ctx);
      const { employeeId } = parseInput(z.object({ employeeId: id }), args);
      if (!ORG_ROLES.includes(user.role as (typeof ORG_ROLES)[number])) {
        const viewerId = await ctx.getViewerEmployeeId();
        const target = await ctx.prisma.employee.findUnique({ where: { id: employeeId }, select: { managerId: true } });
        if (viewerId !== employeeId && target?.managerId !== viewerId) throw forbidden();
      }
      const [employee, rows] = await Promise.all([
        ctx.prisma.employee.findUnique({
          where: { id: employeeId },
          select: {
            joinedAt: true,
            exitedAt: true,
            designation: { select: { title: true } },
          },
        }),
        ctx.prisma.employeeOrganizationHistory.findMany({
          where: { employeeId },
          include: { changedBy: { select: { email: true } } },
          orderBy: [{ effectiveAt: "desc" }, { createdAt: "desc" }],
        }),
      ]);
      if (!employee) throw badInput("Employee not found");

      const idsByField = new Map<HistoryField, Set<string>>();
      for (const row of rows) {
        if (!(row.field in historyFieldMeta)) continue;
        const field = row.field as HistoryField;
        const ids = idsByField.get(field) ?? new Set<string>();
        if (row.oldValue) ids.add(row.oldValue);
        if (row.newValue) ids.add(row.newValue);
        idsByField.set(field, ids);
      }
      const [departments, designations, locations, teams, costCentres, businessUnits, employees] = await Promise.all([
        ctx.prisma.department.findMany({ where: { id: { in: [...(idsByField.get("departmentId") ?? [])] } }, select: { id: true, name: true } }),
        ctx.prisma.designation.findMany({ where: { id: { in: [...(idsByField.get("designationId") ?? [])] } }, select: { id: true, title: true } }),
        ctx.prisma.location.findMany({ where: { id: { in: [...(idsByField.get("locationId") ?? [])] } }, select: { id: true, name: true } }),
        ctx.prisma.team.findMany({ where: { id: { in: [...(idsByField.get("teamId") ?? [])] } }, select: { id: true, name: true } }),
        ctx.prisma.costCentre.findMany({ where: { id: { in: [...(idsByField.get("costCentreId") ?? [])] } }, select: { id: true, name: true } }),
        ctx.prisma.businessUnit.findMany({ where: { id: { in: [...(idsByField.get("businessUnitId") ?? [])] } }, select: { id: true, name: true } }),
        ctx.prisma.employee.findMany({
          where: {
            id: {
              in: [
                ...(idsByField.get("managerId") ?? []),
                ...(idsByField.get("secondaryManagerId") ?? []),
              ],
            },
          },
          select: { id: true, firstName: true, lastName: true },
        }),
      ]);
      const names = new Map<string, string>([
        ...departments.map((item) => [item.id, item.name] as const),
        ...designations.map((item) => [item.id, item.title] as const),
        ...locations.map((item) => [item.id, item.name] as const),
        ...teams.map((item) => [item.id, item.name] as const),
        ...costCentres.map((item) => [item.id, item.name] as const),
        ...businessUnits.map((item) => [item.id, item.name] as const),
        ...employees.map((item) => [item.id, `${item.firstName} ${item.lastName}`.trim()] as const),
      ]);

      const timeline: TimelineEntry[] = rows
        .filter((row) => row.field in historyFieldMeta && row.reason !== "Employee created")
        .map((row) => {
          const meta = historyFieldMeta[row.field as HistoryField];
          const oldValue = row.oldValue ? names.get(row.oldValue) ?? "Unknown" : null;
          const newValue = row.newValue ? names.get(row.newValue) ?? "Unknown" : null;
          return {
            ...row,
            effectiveAt: row.effectiveAt.toISOString().slice(0, 10),
            createdAt: row.createdAt.toISOString(),
            changedBy: row.changedBy.email,
            eventType: meta.eventType,
            title: meta.title,
            description: historyDescription(meta.label, oldValue, newValue),
          };
        });

      const joinedAt = employee.joinedAt.toISOString().slice(0, 10);
      timeline.push({
        id: `joined-${employeeId}`,
        employeeId,
        field: "joinedAt",
        oldValue: null,
        newValue: employee.designation.title,
        effectiveAt: joinedAt,
        reason: null,
        changedBy: "PeopleSync",
        createdAt: employee.joinedAt.toISOString(),
        eventType: "JOINED",
        title: "Joined Cloud Analogy",
        description: `Joined as ${employee.designation.title}`,
      });

      const timelineEnd = employee.exitedAt ?? new Date();
      const endYear = timelineEnd.getUTCFullYear();
      const joinedYear = employee.joinedAt.getUTCFullYear();
      for (let year = joinedYear + 1; year <= endYear; year += 1) {
        const anniversary = new Date(Date.UTC(year, employee.joinedAt.getUTCMonth(), employee.joinedAt.getUTCDate()));
        if (anniversary > timelineEnd) continue;
        const years = year - joinedYear;
        timeline.push({
          id: `anniversary-${employeeId}-${year}`,
          employeeId,
          field: "joinedAt",
          oldValue: null,
          newValue: `${years}`,
          effectiveAt: anniversary.toISOString().slice(0, 10),
          reason: null,
          changedBy: "PeopleSync",
          createdAt: anniversary.toISOString(),
          eventType: "WORK_ANNIVERSARY",
          title: `${ordinal(years)} Work Anniversary`,
          description: `Completed ${years} ${years === 1 ? "year" : "years"} at Cloud Analogy`,
        });
      }

      if (employee.exitedAt) {
        timeline.push({
          id: `exited-${employeeId}`,
          employeeId,
          field: "exitedAt",
          oldValue: null,
          newValue: null,
          effectiveAt: employee.exitedAt.toISOString().slice(0, 10),
          reason: null,
          changedBy: "PeopleSync",
          createdAt: employee.exitedAt.toISOString(),
          eventType: "EMPLOYMENT_ENDED",
          title: "Employment ended",
          description: "Last working day",
        });
      }

      return timeline.sort((a, b) =>
        b.effectiveAt.localeCompare(a.effectiveAt) || b.createdAt.localeCompare(a.createdAt),
      );
    },
    organizationStats: async (_: unknown, __: unknown, ctx: GraphQLContext) => {
      requireRole(ctx, ...ORG_ROLES);
        const [counts, statusCounts] = await Promise.all([
          ctx.prisma.employee.groupBy({
            by: ["departmentId", "designationId", "locationId", "teamId", "employmentType", "status", "businessUnitId", "costCentreId"],
            where: { status: { not: "EXITED" } },
            _count: { _all: true },
          }),
          ctx.prisma.employee.groupBy({ by: ["status"], _count: { _all: true } }),
        ]);
        const totalActiveEmployees = counts.filter((row) => row.status === "ACTIVE").reduce((total, row) => total + row._count._all, 0);
      const group = (
        key: "departmentId" | "designationId" | "locationId" | "teamId" | "employmentType" | "status" | "businessUnitId" | "costCentreId",
      ) => {
        const map = new Map<string, number>();
        for (const row of counts) {
          const value = row[key];
          if (!value) continue;
          map.set(value, (map.get(value) ?? 0) + row._count._all);
        }
        return [...map].map(([idValue, count]) => ({ id: idValue, label: idValue, count }));
      };
      const [departments, designations, locations, teams, businessUnits, costCentres] = await Promise.all([
        ctx.prisma.department.findMany({ select: { id: true, name: true } }),
        ctx.prisma.designation.findMany({ select: { id: true, title: true } }),
        ctx.prisma.location.findMany({ select: { id: true, name: true } }),
        ctx.prisma.team.findMany({ select: { id: true, name: true } }),
        ctx.prisma.businessUnit.findMany({ select: { id: true, name: true } }),
        ctx.prisma.costCentre.findMany({ select: { id: true, name: true } }),
      ]);
      const label = (items: OrganizationStat[], idItems: { id: string; name?: string; title?: string }[]) => {
        const names = new Map(idItems.map((item) => [item.id, item.name ?? item.title ?? item.id]));
        return items.map((item) => ({ ...item, label: names.get(item.id) ?? item.label }));
      };
      const byStatus = statusCounts.map((row) => ({
        id: row.status,
        label: row.status.replaceAll("_", " "),
        count: row._count._all,
      }));
      return {
        totalActiveEmployees,
        byDepartment: label(group("departmentId"), departments),
        byDesignation: label(group("designationId"), designations),
        byLocation: label(group("locationId"), locations),
        byTeam: label(group("teamId"), teams),
        byEmploymentType: group("employmentType").map((item) => ({ ...item, label: item.id.replaceAll("_", " ") })),
        byStatus,
        byBusinessUnit: label(group("businessUnitId"), businessUnits),
        byCostCentre: label(group("costCentreId"), costCentres),
      };
    },
  },
  Mutation: {
    createCostCentre: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      const actor = requireRole(ctx, ...ORG_ROLES);
      const input = parseInput(createUnitInput, args);
      try {
        return await ctx.prisma.$transaction(async (tx) => {
          const created = await tx.costCentre.create({ data: input });
          await writeAudit(tx, actor.id, { action: "cost_centre.create", entity: "CostCentre", entityId: created.id, changes: input });
          return created;
        });
      } catch (error) {
        if ((error as { code?: string }).code === "P2002") throw uniqueInput("A cost centre with that name or code already exists");
        throw error;
      }
    },
    updateCostCentre: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      const actor = requireRole(ctx, ...ORG_ROLES);
      const { id: itemId, ...data } = parseInput(unitInput, args);
      const existing = await ctx.prisma.costCentre.findUnique({ where: { id: itemId } });
      if (!existing) throw badInput("Cost centre not found");
      return ctx.prisma.$transaction(async (tx) => {
        const updated = await tx.costCentre.update({ where: { id: itemId }, data });
        await writeAudit(tx, actor.id, { action: "cost_centre.update", entity: "CostCentre", entityId: itemId, changes: { from: existing.name, to: updated.name, code: updated.code } });
        return updated;
      });
    },
    createBusinessUnit: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      const actor = requireRole(ctx, ...ORG_ROLES);
      const input = parseInput(createUnitInput, args);
      try {
        return await ctx.prisma.$transaction(async (tx) => {
          const created = await tx.businessUnit.create({ data: input });
          await writeAudit(tx, actor.id, { action: "business_unit.create", entity: "BusinessUnit", entityId: created.id, changes: input });
          return created;
        });
      } catch (error) {
        if ((error as { code?: string }).code === "P2002") throw uniqueInput("A business unit with that name or code already exists");
        throw error;
      }
    },
    updateBusinessUnit: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      const actor = requireRole(ctx, ...ORG_ROLES);
      const { id: itemId, ...data } = parseInput(unitInput, args);
      const existing = await ctx.prisma.businessUnit.findUnique({ where: { id: itemId } });
      if (!existing) throw badInput("Business unit not found");
      return ctx.prisma.$transaction(async (tx) => {
        const updated = await tx.businessUnit.update({ where: { id: itemId }, data });
        await writeAudit(tx, actor.id, { action: "business_unit.update", entity: "BusinessUnit", entityId: itemId, changes: { from: existing.name, to: updated.name, code: updated.code } });
        return updated;
      });
    },
    setOrganizationUnitActive: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      const actor = requireRole(ctx, ...ORG_ROLES);
      const input = parseInput(z.object({
        entity: z.enum(["Department", "Designation", "Location", "Team", "CostCentre", "BusinessUnit"]),
        id,
        isActive: z.boolean(),
      }), args);
      return activeUnit(input.entity, input.id, input.isActive, ctx, actor.id);
    },
    assignEmployeeOrganization: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      const actor = requireRole(ctx, ...ORG_ROLES);
      const { input } = parseInput(z.object({ input: assignmentInput }), args);
      await ctx.prisma.$transaction((tx) => applyAssignments(tx, actor.id, input));
      return ctx.prisma.employee.findUnique({ where: { id: input.employeeId }, include: employeeReturn });
    },
    bulkAssignEmployeeOrganization: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      const actor = requireRole(ctx, ...ORG_ROLES);
      const { inputs } = parseInput(z.object({ inputs: z.array(assignmentInput).min(1).max(100) }), args);
      if (new Set(inputs.map((input) => input.employeeId)).size !== inputs.length) {
        throw badInput("An employee may appear only once in a bulk assignment");
      }
      await ctx.prisma.$transaction(async (tx) => {
        for (const input of inputs) await applyAssignments(tx, actor.id, input);
      });
      return inputs.length;
    },
    reassignManager: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      const actor = requireRole(ctx, ...ORG_ROLES);
      const input = parseInput(managerInput, args);
      await ctx.prisma.$transaction((tx) => applyAssignments(tx, actor.id, input));
      return ctx.prisma.employee.findUnique({ where: { id: input.employeeId }, include: employeeReturn });
    },
  },
} as unknown as Resolvers<GraphQLContext>;

type OrganizationStat = { id: string; label: string; count: number };
