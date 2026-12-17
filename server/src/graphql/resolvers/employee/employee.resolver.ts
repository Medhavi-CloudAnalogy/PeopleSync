import { z } from "zod";
import { GraphQLError } from "graphql";
import type { Prisma } from "@prisma/client";
import type { GraphQLContext } from "../../context";
import { HR_ROLES, requireAuth, requireRole } from "../../../utils/guards";
import { parseInput, pageInput } from "../../../utils/validation";
import { writeAudit } from "../../../utils/audit";
import { profilePhotoUrl } from "../../../utils/profile-photo-storage";
import { deleteFirebaseUser, ensureFirebaseUser, setFirebaseUserDisabled } from "../../../utils/firebase-users";
import { assertNoManagerCycle } from "../../../utils/cycles";
import { employeeInclude, employeeProfileInclude } from "./employee.select";
import { canViewPersonal } from "./employee.access";
import { jobDetailsSchema } from "../profile/profile.validation";

type EmployeeRow = Prisma.EmployeeGetPayload<{ include: typeof employeeInclude }>;

// ---------- validation ----------
const idField = z.string().min(1).max(50);
const dateField = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD")
  .refine((v) => !Number.isNaN(Date.parse(v)), "Invalid date");
const emailField = z.string().trim().toLowerCase().pipe(z.email().max(254));
const optionalText = (max: number) =>
  z.string().trim().max(max).nullish().transform((v) => v || null);

const createEmployeeSchema = z.object({
  email: emailField,
  firstName: z.string().trim().min(1).max(100),
  lastName: z.string().trim().min(1).max(100),
  phone: optionalText(30),
  personalEmail: emailField.nullish(),
  dateOfBirth: dateField.nullish(),
  gender: z.enum(["MALE", "FEMALE", "OTHER"]).nullish(),
  departmentId: idField,
  designationId: idField,
  locationId: idField,
  teamId: idField.nullish(),
  managerId: idField.nullish(),
  secondaryManagerId: idField.nullish(),
  costCentreId: idField.nullish(),
  businessUnitId: idField.nullish(),
  employmentType: z
    .enum(["FULL_TIME", "PART_TIME", "CONTRACT", "INTERN"])
    .nullish()
    .transform((v) => v ?? "FULL_TIME"),
  joinedAt: dateField,
  probationEndsAt: dateField.nullish(),
});

const updateEmployeeSchema = z.object({
  firstName: z.string().trim().min(1).max(100).optional(),
  lastName: z.string().trim().min(1).max(100).optional(),
  middleName: optionalText(100).optional(),
  displayName: optionalText(150).optional(),
  // omitted keeps the stored phone; null or blank clears it
  phone: z.string().trim().max(30).nullable().transform((v) => v || null).optional(),
  personalEmail: emailField.nullish(),
  dateOfBirth: dateField.nullish(),
  gender: z.enum(["MALE", "FEMALE", "OTHER"]).nullish(),
  departmentId: idField.nullish(),
  designationId: idField.nullish(),
  locationId: idField.nullish(),
  teamId: idField.nullish(),
  managerId: idField.nullish(),
  secondaryManagerId: idField.nullish(),
  costCentreId: idField.nullish(),
  businessUnitId: idField.nullish(),
  employmentType: z.enum(["FULL_TIME", "PART_TIME", "CONTRACT", "INTERN"]).optional(),
  probationEndsAt: dateField.nullish(),
  effectiveAt: dateField.nullish(),
  reason: z.string().trim().max(500).nullish(),
  jobDetails: jobDetailsSchema.nullable().optional(),
});

const exitEmployeeSchema = z.object({ exitedAt: dateField });


const employeesInput = pageInput.extend({
  departmentId: idField.nullish().transform((v) => v || undefined),
  status: z.enum(["ACTIVE", "ON_NOTICE", "EXITED"]).nullish().transform((v) => v ?? undefined),
});

// ---------- helpers ----------
const badInput = (message: string) =>
  new GraphQLError(message, { extensions: { code: "BAD_USER_INPUT" } });

const toDate = (v?: string | null) => (v ? new Date(`${v}T00:00:00.000Z`) : null);
const isoDate = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : null);

const guarded =
  <T>(read: (e: EmployeeRow) => T) =>
    async (e: EmployeeRow, _args: unknown, ctx: GraphQLContext) =>
      (await canViewPersonal(ctx, e)) ? read(e) : null;

// ---------- resolvers ----------
export const employeeResolvers = {
  Employee: {
    email: (e: EmployeeRow) => e.user.email,
    hasOwnProfilePhoto: (e: EmployeeRow, _args: unknown, ctx: GraphQLContext) =>
      ctx.user?.id === e.userId && !!e.profilePhotoKey,
    profilePhotoUrl: (e: EmployeeRow, _args: unknown, ctx: GraphQLContext) => {
      const viewer = requireAuth(ctx);
      if (e.status === "EXITED" && viewer.id !== e.userId && !HR_ROLES.includes(viewer.role)) return null;
      return profilePhotoUrl(e.profilePhotoKey);
    },
    // Resolve the employee role through its linked user account.
    role: (e: EmployeeRow) => e.user.role,
    secondLevelManager: async (e: EmployeeRow, _args: unknown, ctx: GraphQLContext) => {
      if (!e.managerId) return null;
      const manager = await ctx.prisma.employee.findUnique({
        where: { id: e.managerId },
        select: {
          manager: {
            select: { id: true, employeeCode: true, firstName: true, lastName: true },
          },
        },
      });
      return manager?.manager ?? null;
    },
    phone: guarded((e) => e.phone),
    personalEmail: guarded((e) => e.personalEmail),
    gender: guarded((e) => e.gender),
    employmentType: guarded((e) => e.employmentType),
    dateOfBirth: guarded((e) => isoDate(e.dateOfBirth)),
    joinedAt: guarded((e) => isoDate(e.joinedAt)),
    probationEndsAt: guarded((e) => isoDate(e.probationEndsAt)),
    exitedAt: guarded((e) => isoDate(e.exitedAt)),
  },

  Query: {
    employees: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      requireAuth(ctx);
      const { page, pageSize, search, departmentId, status } = parseInput(employeesInput, args);

      const where: Prisma.EmployeeWhereInput = {
        status: status ?? { not: "EXITED" }, // exited staff only show when asked for
        ...(departmentId && { departmentId }),
        ...(search && {
          OR: [
            { firstName: { contains: search, mode: "insensitive" } },
            { lastName: { contains: search, mode: "insensitive" } },
            { employeeCode: { contains: search, mode: "insensitive" } },
            { user: { email: { contains: search, mode: "insensitive" } } },
          ],
        }),
      };

      const [items, total] = await ctx.prisma.$transaction([
        ctx.prisma.employee.findMany({
          where,
          orderBy: [{ firstName: "asc" }, { lastName: "asc" }],
          skip: (page - 1) * pageSize,
          take: pageSize,
          include: employeeInclude,
        }),
        ctx.prisma.employee.count({ where }),
      ]);

      return { items, total, page, pageSize };
    },

    employee: (_: unknown, args: { id: string }, ctx: GraphQLContext) => {
      requireAuth(ctx);
      return ctx.prisma.employee.findUnique({
        where: { id: args.id },
        include: employeeProfileInclude,
      });
    },
  },

  Mutation: {
    createEmployee: async (_: unknown, args: { input?: unknown }, ctx: GraphQLContext) => {
      const actor = requireRole(ctx, ...HR_ROLES);
      const input = parseInput(createEmployeeSchema, args.input);

      const [department, designation, location, team, manager, secondaryManager, costCentre, businessUnit, existingUser, company] =
        await Promise.all([
          ctx.prisma.department.findFirst({ where: { id: input.departmentId, isActive: true } }),
          ctx.prisma.designation.findFirst({ where: { id: input.designationId, isActive: true } }),
          ctx.prisma.location.findFirst({ where: { id: input.locationId, isActive: true } }),
          input.teamId
            ? ctx.prisma.team.findFirst({
              where: { id: input.teamId, isActive: true, departmentId: input.departmentId },
            })
            : null,
          input.managerId
            ? ctx.prisma.employee.findFirst({
              where: { id: input.managerId, status: { not: "EXITED" } },
            })
            : null,
          input.secondaryManagerId
            ? ctx.prisma.employee.findFirst({ where: { id: input.secondaryManagerId, status: { not: "EXITED" } } })
            : null,
          input.costCentreId
            ? ctx.prisma.costCentre.findFirst({ where: { id: input.costCentreId, isActive: true } })
            : null,
          input.businessUnitId
            ? ctx.prisma.businessUnit.findFirst({ where: { id: input.businessUnitId, isActive: true } })
            : null,
          ctx.prisma.user.findUnique({ where: { email: input.email } }),
          ctx.prisma.company.findFirst(),
        ]);

      if (!department) throw badInput("Department not found");
      if (!designation) throw badInput("Designation not found");
      if (!location) throw badInput("Location not found");
      if (input.teamId && !team) throw badInput("Team not found in that department");
      if (input.managerId && !manager) throw badInput("Reporting manager not found");
      if (input.secondaryManagerId && !secondaryManager) throw badInput("Secondary manager not found");
      if (input.secondaryManagerId === input.managerId && input.managerId) throw badInput("Primary and secondary managers must be different");
      if (input.costCentreId && !costCentre) throw badInput("Cost centre not found");
      if (input.businessUnitId && !businessUnit) throw badInput("Business unit not found");
      if (existingUser) throw badInput("A user with that email already exists");
      if (!company) throw new GraphQLError("Company is not set up");

      // External side effect first; undone below if the database write fails
      const firebase = await ensureFirebaseUser(input.email);

      try {
        return await ctx.prisma.$transaction(async (tx) => {
          const { employeeSeq } = await tx.company.update({
            where: { id: company.id },
            data: { employeeSeq: { increment: 1 } },
            select: { employeeSeq: true },
          });

          const user = await tx.user.create({
            data: { email: input.email, firebaseUid: firebase.uid, role: "EMPLOYEE" },
          });

          const employee = await tx.employee.create({
            data: {
              employeeCode: `EMP-${String(employeeSeq).padStart(4, "0")}`,
              userId: user.id,
              firstName: input.firstName,
              lastName: input.lastName,
              personalEmail: input.personalEmail ?? null,
              phone: input.phone,
              dateOfBirth: toDate(input.dateOfBirth),
              gender: input.gender ?? null,
              departmentId: input.departmentId,
              designationId: input.designationId,
              locationId: input.locationId,
              teamId: input.teamId ?? null,
              managerId: input.managerId ?? null,
              ...(input.secondaryManagerId !== undefined && { secondaryManagerId: input.secondaryManagerId }),
              ...(input.costCentreId !== undefined && { costCentreId: input.costCentreId }),
              ...(input.businessUnitId !== undefined && { businessUnitId: input.businessUnitId }),
              employmentType: input.employmentType,
              joinedAt: toDate(input.joinedAt)!,
              probationEndsAt: toDate(input.probationEndsAt),
            },
            include: employeeInclude,
          });

          // Audit rows list what was set, never personal data (phone, birth date, personal email)
          await writeAudit(tx, actor.id, {
            action: "employee.create",
            entity: "Employee",
            entityId: employee.id,
            changes: {
              employeeCode: employee.employeeCode,
              email: input.email,
              departmentId: employee.departmentId,
              designationId: employee.designationId,
              locationId: employee.locationId,
              teamId: employee.teamId,
              managerId: employee.managerId,
            },
          });
          await tx.employeeOrganizationHistory.createMany({
            data: ([
              ["departmentId", employee.departmentId],
              ["designationId", employee.designationId],
              ["locationId", employee.locationId],
              ["teamId", employee.teamId],
              ["managerId", employee.managerId],
              ["secondaryManagerId", employee.secondaryManagerId],
              ["costCentreId", employee.costCentreId],
              ["businessUnitId", employee.businessUnitId],
            ] as const).map(([field, newValue]) => ({
              employeeId: employee.id,
              field,
              oldValue: null,
              newValue,
              effectiveAt: employee.joinedAt,
              reason: "Initial assignment",
              changedById: actor.id,
            })),
          });

          return employee;
        });
      } catch (e) {
        if (firebase.created) await deleteFirebaseUser(firebase.uid);
        if ((e as { code?: string }).code === "P2002") {
          throw badInput("A user or employee with these details already exists");
        }
        throw e;
      }
    },
    updateEmployee: async (
      _: unknown,
      args: { id: string; input?: unknown },
      ctx: GraphQLContext
    ) => {
      const actor = requireRole(ctx, ...HR_ROLES);
      const input = parseInput(updateEmployeeSchema, args.input);
      const raw = (args.input ?? {}) as Record<string, unknown>;

      const existing = await ctx.prisma.employee.findUnique({ where: { id: args.id } });
      if (!existing) throw badInput("Employee not found");
      if (existing.status === "EXITED") throw badInput("Cannot edit an exited employee");

      // Validate any changed foreign keys before writing anything.
      const [department, designation, location, team, manager, secondaryManager, costCentre, businessUnit] = await Promise.all([
        input.departmentId
          ? ctx.prisma.department.findFirst({ where: { id: input.departmentId, isActive: true } })
          : null,
        input.designationId
          ? ctx.prisma.designation.findFirst({ where: { id: input.designationId, isActive: true } })
          : null,
        input.locationId
          ? ctx.prisma.location.findFirst({ where: { id: input.locationId, isActive: true } })
          : null,
        input.teamId
          ? ctx.prisma.team.findFirst({
            where: {
              id: input.teamId,
              isActive: true,
              departmentId: input.departmentId ?? existing.departmentId,
            },
          })
          : null,
        input.managerId
          ? ctx.prisma.employee.findFirst({ where: { id: input.managerId, status: { not: "EXITED" } } })
          : null,
        input.secondaryManagerId
          ? ctx.prisma.employee.findFirst({ where: { id: input.secondaryManagerId, status: { not: "EXITED" } } })
          : null,
        input.costCentreId
          ? ctx.prisma.costCentre.findFirst({ where: { id: input.costCentreId, isActive: true } })
          : null,
        input.businessUnitId
          ? ctx.prisma.businessUnit.findFirst({ where: { id: input.businessUnitId, isActive: true } })
          : null,
      ]);

      if (input.departmentId && !department) throw badInput("Department not found");
      if (input.designationId && !designation) throw badInput("Designation not found");
      if (input.locationId && !location) throw badInput("Location not found");
      if (input.teamId && !team) throw badInput("Team not found in that department");
      if (input.managerId) {
        if (!manager) throw badInput("Reporting manager not found");
        await assertNoManagerCycle(ctx.prisma, args.id, input.managerId);
      }
      if (input.secondaryManagerId && input.secondaryManagerId === args.id) throw badInput("An employee cannot report to themselves");
      if (input.secondaryManagerId === null && "secondaryManagerId" in raw && !secondaryManager) {
        // Explicit clearing is allowed.
      } else if (input.secondaryManagerId && !secondaryManager) {
        throw badInput("Secondary manager not found");
      }
      if (input.costCentreId && !costCentre) throw badInput("Cost centre not found");
      if (input.businessUnitId && !businessUnit) throw badInput("Business unit not found");
      if (input.departmentId && existing.teamId && !("teamId" in raw)) {
        throw badInput("Select or clear a team when transferring departments");
      }

      const data: Prisma.EmployeeUpdateInput = {
        ...(input.firstName !== undefined && { firstName: input.firstName }),
        ...(input.lastName !== undefined && { lastName: input.lastName }),
        ...(input.phone !== undefined && { phone: input.phone }),
        ...(input.personalEmail !== undefined && { personalEmail: input.personalEmail }),
        ...(input.dateOfBirth !== undefined && { dateOfBirth: toDate(input.dateOfBirth) }),
        ...(input.gender !== undefined && { gender: input.gender }),
        ...(input.employmentType !== undefined && { employmentType: input.employmentType }),
        ...(input.probationEndsAt !== undefined && { probationEndsAt: toDate(input.probationEndsAt) }),
        ...(input.departmentId && { department: { connect: { id: input.departmentId } } }),
        ...(input.designationId && { designation: { connect: { id: input.designationId } } }),
        ...(input.locationId && { location: { connect: { id: input.locationId } } }),
        // "teamId" in raw / "managerId" in raw lets an explicit "" clear the relation,
        // distinct from the field being omitted from the input entirely.
        ...("teamId" in raw &&
          (input.teamId
            ? { team: { connect: { id: input.teamId } } }
            : { team: { disconnect: true } })),
        ...("managerId" in raw &&
          (input.managerId
            ? { manager: { connect: { id: input.managerId } } }
            : { manager: { disconnect: true } })),
        ...("secondaryManagerId" in raw &&
          (input.secondaryManagerId
            ? { secondaryManager: { connect: { id: input.secondaryManagerId } } }
            : { secondaryManager: { disconnect: true } })),
        ...(input.costCentreId && { costCentre: { connect: { id: input.costCentreId } } }),
        ...("costCentreId" in raw && !input.costCentreId && { costCentre: { disconnect: true } }),
        ...(input.businessUnitId && { businessUnit: { connect: { id: input.businessUnitId } } }),
        ...("businessUnitId" in raw && !input.businessUnitId && { businessUnit: { disconnect: true } }),
      };

      return ctx.prisma.$transaction(async (tx) => {
        const employee = await tx.employee.update({
          where: { id: args.id },
          data,
          include: employeeInclude,
        });
        if (
          input.middleName !== undefined ||
          input.displayName !== undefined ||
          input.jobDetails !== undefined
        ) {
          await tx.employeeProfileDetails.upsert({
            where: { employeeId: employee.id },
            create: {
              employeeId: employee.id,
              middleName: input.middleName ?? null,
              displayName: input.displayName ?? null,
              ...(input.jobDetails !== undefined && {
                jobDetails: JSON.parse(JSON.stringify(input.jobDetails ?? {})) as Prisma.InputJsonValue,
              }),
            },
            update: {
              ...(input.middleName !== undefined && { middleName: input.middleName }),
              ...(input.displayName !== undefined && { displayName: input.displayName }),
              ...(input.jobDetails !== undefined && {
                jobDetails: JSON.parse(JSON.stringify(input.jobDetails ?? {})) as Prisma.InputJsonValue,
              }),
            },
          });
        }
        const tracked = ["departmentId", "designationId", "locationId", "teamId", "managerId", "secondaryManagerId", "costCentreId", "businessUnitId"] as const;
        const history = tracked
          .filter((field) => field in raw && existing[field] !== employee[field])
          .map((field) => ({
            employeeId: employee.id,
            field,
            oldValue: existing[field],
            newValue: employee[field],
            effectiveAt: toDate(input.effectiveAt) ?? new Date(),
            reason: input.reason ?? null,
            changedById: actor.id,
          }));
        if (history.length) await tx.employeeOrganizationHistory.createMany({ data: history });

        // Only field names, never values, since some of these are personal data
        await writeAudit(tx, actor.id, {
          action: "employee.update",
          entity: "Employee",
          entityId: employee.id,
          changes: { fields: Object.keys(raw) },
        });

        return employee;
      });
    },

    exitEmployee: async (
      _: unknown,
      args: { id: string; exitedAt: string },
      ctx: GraphQLContext
    ) => {
      const actor = requireRole(ctx, ...HR_ROLES);
      const { exitedAt } = parseInput(exitEmployeeSchema, { exitedAt: args.exitedAt });

      const existing = await ctx.prisma.employee.findUnique({ where: { id: args.id } });
      if (!existing) throw badInput("Employee not found");
      if (existing.status === "EXITED") throw badInput("Employee has already exited");

      const employee = await ctx.prisma.$transaction(async (tx) => {
        const updated = await tx.employee.update({
          where: { id: args.id },
          data: { status: "EXITED", exitedAt: toDate(exitedAt) },
          include: employeeInclude,
        });
        await tx.user.update({ where: { id: existing.userId }, data: { isActive: false } });
        const reports = await tx.employee.findMany({
          where: { managerId: existing.id, status: { not: "EXITED" } },
          select: { id: true },
        });
        if (reports?.length) {
          await tx.employee.updateMany({
            where: { id: { in: reports.map((report) => report.id) } },
            data: { managerId: existing.managerId },
          });
          await tx.employeeOrganizationHistory.createMany({
            data: reports.map((report) => ({
              employeeId: report.id,
              field: "managerId",
              oldValue: existing.id,
              newValue: existing.managerId,
              effectiveAt: toDate(exitedAt)!,
              reason: "Manager exited; reporting line reassigned",
              changedById: actor.id,
            })),
          });
        }
        const dottedReports = (await tx.employee.findMany({
          where: { secondaryManagerId: existing.id, status: { not: "EXITED" } },
          select: { id: true },
        })) ?? [];
        if (dottedReports.length) {
          await tx.employee.updateMany({
            where: { id: { in: dottedReports.map((report) => report.id) } },
            data: { secondaryManagerId: null },
          });
          await tx.employeeOrganizationHistory.createMany({
            data: dottedReports.map((report) => ({
              employeeId: report.id,
              field: "secondaryManagerId",
              oldValue: existing.id,
              newValue: null,
              effectiveAt: toDate(exitedAt)!,
              reason: "Secondary manager exited; dotted-line relationship removed",
              changedById: actor.id,
            })),
          });
        }
        await writeAudit(tx, actor.id, {
          action: "employee.exit",
          entity: "Employee",
          entityId: updated.id,
          changes: { exitedAt },
        });
        return updated;
      });

      // Outside the transaction: an external call shouldn't hold a DB transaction open,
      // and access is already cut off by isActive above regardless of this succeeding.
      const user = await ctx.prisma.user.findUnique({ where: { id: existing.userId } });
      if (user?.firebaseUid) await setFirebaseUserDisabled(user.firebaseUid, true);

      return employee;
    },
        changeEmployeeRole: async (
      _: unknown,
      args: { id: string; role: "SUPER_ADMIN" | "ADMIN" | "HR" | "MANAGER" | "EMPLOYEE" },
      ctx: GraphQLContext
    ) => {
      const actor = requireRole(ctx, "SUPER_ADMIN", "ADMIN");

      if (args.role === "SUPER_ADMIN") {
        throw badInput("Cannot assign the Super Admin role");
      }

      const employee = await ctx.prisma.employee.findUnique({
        where: { id: args.id },
        include: { user: true },
      });
      if (!employee) throw badInput("Employee not found");
      if (employee.status === "EXITED") throw badInput("Cannot change the role of an exited employee");
      if (employee.userId === actor.id) throw badInput("You cannot change your own role");

      if (employee.user.role === "SUPER_ADMIN") throw badInput("Cannot change the role of a Super Admin");

      const previousRole = employee.user.role;

      const updated = await ctx.prisma.$transaction(async (tx) => {
        await tx.user.update({ where: { id: employee.userId }, data: { role: args.role } });
        await writeAudit(tx, actor.id, {
          action: "employee.role_change",
          entity: "Employee",
          entityId: employee.id,
          changes: { from: previousRole, to: args.role },
        });
        return tx.employee.findUnique({ where: { id: args.id }, include: employeeInclude });
      });

      return updated!;
    },
  },
};
