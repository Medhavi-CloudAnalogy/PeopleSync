import { z } from "zod";
import { GraphQLError } from "graphql";
import type { GraphQLContext } from "../../context";
import { HR_ROLES, requireAuth } from "../../../utils/guards";
import { parseInput } from "../../../utils/validation";
import { writeAudit } from "../../../utils/audit";

const contactInput = z.object({
  name: z.string().trim().min(1).max(100),
  relationship: z.string().trim().min(1).max(50),
  phone: z.string().trim().min(5).max(30),
  isPrimary: z.boolean().nullish().transform((v) => v ?? false),
});

const badInput = (message: string) =>
  new GraphQLError(message, { extensions: { code: "BAD_USER_INPUT" } });

async function canManageContacts(ctx: GraphQLContext, employeeUserId: string) {
  if (!ctx.user) return false;
  if (HR_ROLES.includes(ctx.user.role)) return true;
  return employeeUserId === ctx.user.id; // self only, no manager access
}

export const emergencyContactResolvers = {
  Employee: {
    emergencyContacts: async (
      e: { id: string; userId: string },
      _args: unknown,
      ctx: GraphQLContext
    ) => {
      if (!(await canManageContacts(ctx, e.userId))) return [];
      return ctx.prisma.emergencyContact.findMany({
        where: { employeeId: e.id },
        orderBy: [{ isPrimary: "desc" }, { name: "asc" }],
      });
    },
  },

  Mutation: {
    addEmergencyContact: async (
      _: unknown,
      args: { employeeId: string; input?: unknown },
      ctx: GraphQLContext
    ) => {
      requireAuth(ctx);
      const input = parseInput(contactInput, args.input);

      const employee = await ctx.prisma.employee.findUnique({ where: { id: args.employeeId } });
      if (!employee) throw badInput("Employee not found");
      if (!(await canManageContacts(ctx, employee.userId))) {
        throw new GraphQLError("Forbidden", { extensions: { code: "FORBIDDEN", http: { status: 403 } } });
      }

      return ctx.prisma.$transaction(async (tx) => {
        if (input.isPrimary) {
          await tx.emergencyContact.updateMany({
            where: { employeeId: args.employeeId },
            data: { isPrimary: false },
          });
        }
        const contact = await tx.emergencyContact.create({
          data: { ...input, employeeId: args.employeeId },
        });
        await writeAudit(tx, ctx.user!.id, {
          action: "employee.emergency_contact.add",
          entity: "Employee",
          entityId: args.employeeId,
        });
        return contact;
      });
    },

    updateEmergencyContact: async (
      _: unknown,
      args: { id: string; input?: unknown },
      ctx: GraphQLContext
    ) => {
      requireAuth(ctx);
      const input = parseInput(contactInput, args.input);
      const contact = await ctx.prisma.emergencyContact.findUnique({
        where: { id: args.id },
        include: { employee: { select: { userId: true } } },
      });
      if (!contact) throw badInput("Contact not found");
      if (!(await canManageContacts(ctx, contact.employee.userId))) {
        throw new GraphQLError("Forbidden", { extensions: { code: "FORBIDDEN", http: { status: 403 } } });
      }

      return ctx.prisma.$transaction(async (tx) => {
        if (input.isPrimary) {
          await tx.emergencyContact.updateMany({
            where: { employeeId: contact.employeeId, id: { not: args.id } },
            data: { isPrimary: false },
          });
        }
        const updated = await tx.emergencyContact.update({
          where: { id: args.id },
          data: input,
        });
        await writeAudit(tx, ctx.user!.id, {
          action: "employee.emergency_contact.update",
          entity: "Employee",
          entityId: contact.employeeId,
        });
        return updated;
      });
    },

    removeEmergencyContact: async (
      _: unknown,
      args: { id: string },
      ctx: GraphQLContext
    ) => {
      requireAuth(ctx);
      const contact = await ctx.prisma.emergencyContact.findUnique({
        where: { id: args.id },
        include: { employee: { select: { userId: true } } },
      });
      if (!contact) throw badInput("Contact not found");
      if (!(await canManageContacts(ctx, contact.employee.userId))) {
        throw new GraphQLError("Forbidden", { extensions: { code: "FORBIDDEN", http: { status: 403 } } });
      }

      await ctx.prisma.$transaction(async (tx) => {
        await tx.emergencyContact.delete({ where: { id: args.id } });
        await writeAudit(tx, ctx.user!.id, {
          action: "employee.emergency_contact.remove",
          entity: "Employee",
          entityId: contact.employeeId,
        });
      });
      return true;
    },
  },
};