import { z } from "zod";
import { GraphQLError } from "graphql";
import type { GraphQLContext } from "../../context";
import { requireRole } from "../../../utils/guards";
import { parseInput } from "../../../utils/validation";
import { writeAudit } from "../../../utils/audit";

const HR_ROLES = ["SUPER_ADMIN", "ADMIN", "HR"] as const;

const bad = (message: string) =>
  new GraphQLError(message, { extensions: { code: "BAD_USER_INPUT" } });

const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use HH:mm (24-hour)");
const id = z.string().min(1).max(50);

const shiftInput = z
  .object({
    name: z.string().trim().min(2).max(60),
    startTime: hhmm,
    endTime: hhmm,
    graceMinutes: z.number().int().min(0).max(120).nullish(),
    fullDayMinutes: z.number().int().min(60).max(960).nullish(),
    halfDayMinutes: z.number().int().min(30).max(960).nullish(),
    breakMinutes: z.number().int().min(0).max(480).nullish(),
  })
  .transform((v) => ({
    ...v,
    graceMinutes: v.graceMinutes ?? 15,
    fullDayMinutes: v.fullDayMinutes ?? 480,
    halfDayMinutes: v.halfDayMinutes ?? 240,
    breakMinutes: v.breakMinutes ?? undefined,
  }))
  .refine((v) => v.halfDayMinutes < v.fullDayMinutes, {
    message: "Half-day minutes must be less than full-day minutes",
    path: ["halfDayMinutes"],
  });

const createArgs = z.object({ input: shiftInput });
const updateArgs = z.object({ id, input: shiftInput });
const idArgs = z.object({ id });
const activeArgs = z.object({ id, isActive: z.boolean() });
const assignArgs = z.object({ employeeId: id, shiftId: id.nullish() });

const nameTaken = (e: unknown) => (e as { code?: string }).code === "P2002";

export const shiftResolvers = {
  Query: {
    shifts: async (_: unknown, __: unknown, ctx: GraphQLContext) => {
      requireRole(ctx, ...HR_ROLES);
      return ctx.prisma.shift.findMany({
        orderBy: [{ isDefault: "desc" }, { name: "asc" }],
      });
    },
  },

  Mutation: {
    createShift: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      const actor = requireRole(ctx, ...HR_ROLES);
      const { input } = parseInput(createArgs, args);
      try {
        return await ctx.prisma.$transaction(async (tx) => {
          const shift = await tx.shift.create({ data: input });
          await writeAudit(tx, actor.id, {
            action: "shift.create",
            entity: "Shift",
            entityId: shift.id,
            changes: input,
          });
          return shift;
        });
      } catch (e) {
        if (nameTaken(e)) throw bad("A shift with that name already exists");
        throw e;
      }
    },

    updateShift: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      const actor = requireRole(ctx, ...HR_ROLES);
      const { id: shiftId, input } = parseInput(updateArgs, args);
      try {
        return await ctx.prisma.$transaction(async (tx) => {
          const existing = await tx.shift.findUnique({ where: { id: shiftId } });
          if (!existing) throw bad("Shift not found");
          const shift = await tx.shift.update({ where: { id: shiftId }, data: input });
          await writeAudit(tx, actor.id, {
            action: "shift.update",
            entity: "Shift",
            entityId: shiftId,
            changes: input,
          });
          return shift;
        });
      } catch (e) {
        if (nameTaken(e)) throw bad("A shift with that name already exists");
        throw e;
      }
    },

    // the unique index allows one default, so clear the old one first, in the same transaction
    setDefaultShift: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      const actor = requireRole(ctx, ...HR_ROLES);
      const { id: shiftId } = parseInput(idArgs, args);
      return ctx.prisma.$transaction(async (tx) => {
        const target = await tx.shift.findUnique({ where: { id: shiftId } });
        if (!target) throw bad("Shift not found");
        if (!target.isActive) throw bad("An inactive shift cannot be the default");
        await tx.shift.updateMany({ where: { isDefault: true }, data: { isDefault: false } });
        const shift = await tx.shift.update({ where: { id: shiftId }, data: { isDefault: true } });
        await writeAudit(tx, actor.id, {
          action: "shift.set_default",
          entity: "Shift",
          entityId: shiftId,
          changes: { name: shift.name },
        });
        return shift;
      });
    },

    setShiftActive: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      const actor = requireRole(ctx, ...HR_ROLES);
      const { id: shiftId, isActive } = parseInput(activeArgs, args);
      return ctx.prisma.$transaction(async (tx) => {
        const target = await tx.shift.findUnique({ where: { id: shiftId } });
        if (!target) throw bad("Shift not found");
        if (!isActive) {
          if (target.isDefault) throw bad("Make another shift the default before deactivating this one");
          const assigned = await tx.employee.count({ where: { shiftId } });
          if (assigned > 0) throw bad(`${assigned} employee(s) are assigned to this shift`);
        }
        const shift = await tx.shift.update({ where: { id: shiftId }, data: { isActive } });
        await writeAudit(tx, actor.id, {
          action: "shift.set_active",
          entity: "Shift",
          entityId: shiftId,
          changes: { isActive },
        });
        return shift;
      });
    },

    // shiftId null = back to the company default shift
    assignShift: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      const actor = requireRole(ctx, ...HR_ROLES);
      const { employeeId, shiftId } = parseInput(assignArgs, args);
      await ctx.prisma.$transaction(async (tx) => {
        const employee = await tx.employee.findUnique({
          where: { id: employeeId },
          select: { id: true },
        });
        if (!employee) throw bad("Employee not found");
        if (shiftId) {
          const shift = await tx.shift.findUnique({ where: { id: shiftId } });
          if (!shift || !shift.isActive) throw bad("Shift not found or inactive");
        }
        await tx.employee.update({ where: { id: employeeId }, data: { shiftId: shiftId ?? null } });
        await writeAudit(tx, actor.id, {
          action: "employee.assign_shift",
          entity: "Employee",
          entityId: employeeId,
          changes: { shiftId: shiftId ?? null },
        });
      });
      return true;
    },
  },
};