import { z } from "zod";
import { GraphQLError } from "graphql";
import type { GraphQLContext } from "../../context";
import { HR_ROLES, requireAuth } from "../../../utils/guards";
import { parseInput } from "../../../utils/validation";
import { writeAudit } from "../../../utils/audit";
import { decrypt, encrypt, last4 } from "../../../utils/crypto";

const bankAccountInput = z.object({
  accountHolder: z.string().trim().min(1).max(100),
  bankName: z.string().trim().min(1).max(100),
  ifsc: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{4}0[A-Z0-9]{6}$/, "Invalid IFSC code"),
  accountNumber: z
    .string()
    .trim()
    .regex(/^\d{6,20}$/, "Account number must be 6-20 digits"),
});

const badInput = (message: string) =>
  new GraphQLError(message, { extensions: { code: "BAD_USER_INPUT" } });

// Same rule as emergency contacts: HR roles, or the employee about themselves. No manager access.
async function canManageBank(ctx: GraphQLContext, employeeUserId: string) {
  if (!ctx.user) return false;
  if (HR_ROLES.includes(ctx.user.role)) return true;
  return employeeUserId === ctx.user.id;
}

export const bankAccountResolvers = {
  Employee: {
    bankAccount: async (
      e: { id: string; userId: string },
      _args: unknown,
      ctx: GraphQLContext
    ) => {
      if (!(await canManageBank(ctx, e.userId))) return null;
      return ctx.prisma.bankAccount.findUnique({ where: { employeeId: e.id } });
    },
  },

  BankAccount: {
    // The full number is decrypted only for HR roles or the account owner, same rule as the parent field.
    // Note: it is returned in full, not re-masked, because HR genuinely needs it for payroll transfers;
    // the UI is expected to mask it visually and reveal on demand, not the API.
    accountNumber: (bank: { accountNumberCipher: string }) => decrypt(bank.accountNumberCipher),
  },

  Mutation: {
    setBankAccount: async (
      _: unknown,
      args: { employeeId: string; input?: unknown },
      ctx: GraphQLContext
    ) => {
      requireAuth(ctx);
      const input = parseInput(bankAccountInput, args.input);

      const employee = await ctx.prisma.employee.findUnique({ where: { id: args.employeeId } });
      if (!employee) throw badInput("Employee not found");
      if (!(await canManageBank(ctx, employee.userId))) {
        throw new GraphQLError("Forbidden", { extensions: { code: "FORBIDDEN", http: { status: 403 } } });
      }

      const data = {
        accountHolder: input.accountHolder,
        bankName: input.bankName,
        ifsc: input.ifsc,
        accountNumberCipher: encrypt(input.accountNumber),
        accountLast4: last4(input.accountNumber),
      };

      return ctx.prisma.$transaction(async (tx) => {
        const bank = await tx.bankAccount.upsert({
          where: { employeeId: args.employeeId },
          create: { ...data, employeeId: args.employeeId },
          update: data,
        });

        // Only the last 4 and bank name, never the encrypted value or IFSC
        await writeAudit(tx, ctx.user!.id, {
          action: "employee.bank_account.set",
          entity: "Employee",
          entityId: args.employeeId,
          changes: { bankName: bank.bankName, accountLast4: bank.accountLast4 },
        });

        return bank;
      });
    },
  },
};