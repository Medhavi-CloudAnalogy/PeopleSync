import { z } from "zod";
import { GraphQLError } from "graphql";
import type { Prisma } from "@prisma/client";
import type { GraphQLContext } from "../../context";
import { HR_ROLES, requireAuth, requireRole } from "../../../utils/guards";
import { parseInput } from "../../../utils/validation";
import { writeAudit } from "../../../utils/audit";
import { decrypt, encrypt, last4 } from "../../../utils/crypto";
import { companyDate } from "../../../utils/attendance";
import { parseDate } from "../../../utils/leave";
import {
  DEFAULT_TZ,
  SLOT_ORDER,
  dateOnly,
  isValidIdentityNumber,
  maskAccountNumber,
  maskIdentityNumber,
  normalizeIdentityNumber,
  payPeriod,
  round2,
  sumAmounts,
  type IdentityType,
} from "../../../utils/finance";

const fail = (message: string, code: "BAD_USER_INPUT" | "FORBIDDEN" | "NOT_FOUND") =>
  new GraphQLError(message, { extensions: { code } });

// ---------- Validation ----------

const id = z.string().min(1).max(50);
const dateStr = z
  .string()
  .refine((v) => {
    try {
      parseDate(v);
      return true;
    } catch {
      return false;
    }
  }, "Use a valid YYYY-MM-DD date");

const paymentMode = z.enum(["BANK_TRANSFER", "CHEQUE", "CASH"]);
const payCycle = z.enum(["MONTHLY", "BIWEEKLY", "WEEKLY"]);
const taxRegime = z.enum(["NEW", "OLD"]);
const slot = z.enum(["PAN", "PHOTO_ID", "ADDRESS_PROOF"]);
const identityType = z.enum(["PAN", "AADHAAR"]);

// For non-nullable columns: GraphQL sends null for "not provided", which must not overwrite the stored value.
const keep = <T extends z.ZodType>(schema: T) => schema.nullish().transform((v) => v ?? undefined);
const optText = (max: number) => z.string().trim().max(max).nullish().transform((v) => (v === undefined ? undefined : v || null));

const profileInput = z.object({
  paymentMode: keep(paymentMode),
  bankBranch: optText(100),
  payCycle: keep(payCycle),
  taxRegime: keep(taxRegime),
  pfEnabled: keep(z.boolean()),
  pfNumber: optText(30),
  uan: z
    .string()
    .trim()
    .regex(/^\d{12}$/, "UAN must be 12 digits")
    .nullish(),
  pfJoinedAt: dateStr.nullish(),
  pfAccountName: optText(100),
  esiEligible: keep(z.boolean()),
  esiNumber: optText(30),
  lwfEnabled: keep(z.boolean()),
});

const identityInput = z
  .object({
    slot,
    type: identityType,
    number: z.string().trim().min(1).max(30),
    nameOnDocument: z.string().trim().min(1).max(100),
    dateOfBirth: dateStr.nullish(),
    parentName: optText(100),
    address: optText(300),
    gender: z.enum(["MALE", "FEMALE", "OTHER"]).nullish(),
    enrollmentNumber: optText(30),
    fileCount: z.number().int().min(0).max(20).nullish(),
    verified: z.boolean().nullish(),
  })
  .superRefine((v, c) => {
    if (v.slot === "PAN" && v.type !== "PAN") c.addIssue({ code: "custom", path: ["type"], message: "The PAN slot needs a PAN document" });
    if (v.type === "PAN" && v.slot !== "PAN") c.addIssue({ code: "custom", path: ["slot"], message: "A PAN document belongs in the PAN slot" });
    if (!isValidIdentityNumber(v.type, normalizeIdentityNumber(v.type, v.number))) {
      c.addIssue({ code: "custom", path: ["number"], message: v.type === "PAN" ? "Invalid PAN" : "Aadhaar must be 12 digits" });
    }
  });

const amount = z.number().finite().min(0).max(1_000_000_000);
const lineName = z.string().trim().min(1).max(80);

const revisionInput = z
  .object({
    effectiveFrom: dateStr,
    components: z
      .array(z.object({ name: lineName, annualAmount: amount.refine((n) => n > 0, "Amount must be above zero") }))
      .min(1)
      .max(30),
  })
  .refine(
    (v) => new Set(v.components.map((c) => c.name.toLowerCase())).size === v.components.length,
    { message: "Component names must be unique", path: ["components"] },
  );

const payslipInput = z
  .object({
    year: z.number().int().min(2000).max(2100),
    month: z.number().int().min(1).max(12),
    totalWorkingDays: z.number().min(0).max(31),
    lossOfPayDays: z.number().min(0).max(31).nullish().transform((v) => v ?? 0),
    earnings: z.array(z.object({ name: lineName, amount })).min(1).max(30),
    contributions: z
      .array(z.object({ name: lineName, amount }))
      .max(30)
      .nullish()
      .transform((v) => v ?? []),
  })
  .superRefine((v, c) => {
    if (v.lossOfPayDays > v.totalWorkingDays) {
      c.addIssue({ code: "custom", path: ["lossOfPayDays"], message: "Loss of pay cannot exceed working days" });
    }
    if (sumAmounts(v.contributions) > sumAmounts(v.earnings)) {
      c.addIssue({ code: "custom", path: ["contributions"], message: "Contributions cannot exceed earnings" });
    }
  });

const employeeArgs = <T extends z.ZodType>(input: T) => z.object({ employeeId: id, input });
const idArgs = z.object({ id });
const yearArgs = z.object({ year: z.number().int().min(2000).max(2100).nullish() });

// ---------- Helpers ----------

async function requireViewerEmployeeId(ctx: GraphQLContext) {
  const viewerId = await ctx.getViewerEmployeeId();
  if (!viewerId) throw fail("No employee profile is linked to this account", "FORBIDDEN");
  return viewerId;
}

async function company(ctx: GraphQLContext) {
  const c = await ctx.prisma.company.findFirst({ select: { name: true, timezone: true } });
  return { name: c?.name ?? null, timezone: c?.timezone ?? DEFAULT_TZ };
}

async function requireEmployee(ctx: GraphQLContext, employeeId: string, code: "BAD_USER_INPUT" | "NOT_FOUND" = "BAD_USER_INPUT") {
  const employee = await ctx.prisma.employee.findUnique({ where: { id: employeeId }, select: { id: true } });
  if (!employee) throw fail("Employee not found", code);
  return employee;
}

// ---------- DTO mappers (exported for tests) ----------

type DecimalLike = number | { toString(): string };
const num = (d: DecimalLike) => Number(d);
const dayOrNull = (d: Date | null | undefined) => (d ? dateOnly(d) : null);

type IdentityRow = {
  id: string;
  slot: string;
  type: string;
  numberCipher: string;
  numberLast4: string;
  nameOnDocument: string;
  dateOfBirth: Date | null;
  parentName: string | null;
  address: string | null;
  gender: string | null;
  enrollmentNumber: string | null;
  fileCount: number;
  verified: boolean;
  verifiedAt: Date | null;
};

export function toIdentityDTO(d: IdentityRow) {
  return {
    id: d.id,
    slot: d.slot,
    type: d.type,
    maskedNumber: maskIdentityNumber(d.type as IdentityType, d.numberLast4),
    fullNumber: decrypt(d.numberCipher),
    nameOnDocument: d.nameOnDocument,
    dateOfBirth: dayOrNull(d.dateOfBirth),
    parentName: d.parentName,
    address: d.address,
    gender: d.gender,
    enrollmentNumber: d.enrollmentNumber,
    fileCount: d.fileCount,
    verified: d.verified,
    verifiedAt: d.verifiedAt ? d.verifiedAt.toISOString() : null,
  };
}

type RevisionRow = {
  id: string;
  effectiveFrom: Date;
  annualAmount: DecimalLike;
  components: { name: string; annualAmount: DecimalLike; sortOrder: number }[];
};

// The current revision is the newest one already in effect; future-dated revisions are scheduled, not current.
export function toRevisionDTOs(rows: RevisionRow[], today: Date) {
  const sorted = [...rows].sort((a, b) => b.effectiveFrom.getTime() - a.effectiveFrom.getTime());
  const currentId = sorted.find((r) => r.effectiveFrom.getTime() <= today.getTime())?.id;
  return sorted.map((r) => ({
    id: r.id,
    effectiveFrom: dateOnly(r.effectiveFrom),
    isCurrent: r.id === currentId,
    annualAmount: num(r.annualAmount),
    components: [...r.components]
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((c) => ({ name: c.name, annualAmount: num(c.annualAmount) })),
  }));
}

type PayslipRow = {
  id: string;
  year: number;
  month: number;
  totalWorkingDays: DecimalLike;
  lossOfPayDays: DecimalLike;
  payableDays: DecimalLike;
  employeeDetails: unknown;
  publishedAt: Date;
  lines: { kind: string; name: string; amount: DecimalLike; sortOrder: number }[];
};

const DETAIL_KEYS = [
  "companyName", "employeeCode", "employeeName", "dateJoined", "department", "designation", "paymentMode",
  "bankName", "ifsc", "bankAccountMasked", "uan", "pfNumber", "esiNumber", "panMasked",
] as const;

export function toPayslipDTO(p: PayslipRow) {
  const pick = (kind: string) =>
    p.lines
      .filter((l) => l.kind === kind)
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((l) => ({ name: l.name, amount: num(l.amount) }));
  const earnings = pick("EARNING");
  const contributions = pick("CONTRIBUTION");
  const totalEarnings = sumAmounts(earnings);
  const totalContributions = sumAmounts(contributions);
  const stored = (p.employeeDetails && typeof p.employeeDetails === "object" ? p.employeeDetails : {}) as Record<string, unknown>;
  const period = payPeriod(p.year, p.month);

  return {
    id: p.id,
    year: p.year,
    month: p.month,
    periodStart: period.start,
    periodEnd: period.end,
    totalWorkingDays: num(p.totalWorkingDays),
    lossOfPayDays: num(p.lossOfPayDays),
    payableDays: num(p.payableDays),
    earnings,
    contributions,
    totalEarnings,
    totalContributions,
    netPay: round2(totalEarnings - totalContributions),
    details: Object.fromEntries(DETAIL_KEYS.map((k) => [k, stored[k] ?? null])),
    publishedAt: p.publishedAt.toISOString(),
  };
}

const profileDTO = (p: {
  id: string;
  employeeId: string;
  paymentMode: string;
  bankBranch: string | null;
  payCycle: string;
  taxRegime: string;
  pfEnabled: boolean;
  pfNumber: string | null;
  uan: string | null;
  pfJoinedAt: Date | null;
  pfAccountName: string | null;
  esiEligible: boolean;
  esiNumber: string | null;
  lwfEnabled: boolean;
}) => ({ ...p, pfJoinedAt: dayOrNull(p.pfJoinedAt) });

const revisionInclude = { components: { orderBy: { sortOrder: "asc" as const } } };
const payslipInclude = { lines: { orderBy: { sortOrder: "asc" as const } } };

const identityDTOs = (docs: IdentityRow[]) =>
  [...docs].sort((a, b) => SLOT_ORDER.indexOf(a.slot as (typeof SLOT_ORDER)[number]) - SLOT_ORDER.indexOf(b.slot as (typeof SLOT_ORDER)[number])).map(toIdentityDTO);

async function listRevisions(ctx: GraphQLContext, employeeId: string) {
  const [rows, { timezone }] = await Promise.all([
    ctx.prisma.salaryRevision.findMany({ where: { employeeId }, include: revisionInclude }),
    company(ctx),
  ]);
  return toRevisionDTOs(rows, companyDate(new Date(), timezone));
}

// ---------- Resolvers ----------

export const financeResolvers = {
  Query: {
    // HR view of one employee, so the payroll screen can pre-fill its forms
    employeeFinance: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      requireRole(ctx, ...HR_ROLES);
      const { employeeId } = parseInput(z.object({ employeeId: id }), args);
      await requireEmployee(ctx, employeeId, "NOT_FOUND");

      const [profile, docs, revisions, payslips] = await Promise.all([
        ctx.prisma.payrollProfile.findUnique({ where: { employeeId } }),
        ctx.prisma.identityDocument.findMany({ where: { employeeId } }),
        listRevisions(ctx, employeeId),
        ctx.prisma.payslip.findMany({
          where: { employeeId },
          include: payslipInclude,
          orderBy: [{ year: "desc" }, { month: "desc" }],
          take: 60,
        }),
      ]);
      return {
        payrollProfile: profile ? profileDTO(profile) : null,
        identityDocuments: identityDTOs(docs),
        revisions,
        payslips: payslips.map(toPayslipDTO),
      };
    },

    myFinanceSummary: async (_: unknown, _args: unknown, ctx: GraphQLContext) => {
      requireAuth(ctx);
      const employeeId = await requireViewerEmployeeId(ctx);

      const [latest, profile, bank, docs] = await Promise.all([
        ctx.prisma.payslip.findFirst({
          where: { employeeId },
          orderBy: [{ year: "desc" }, { month: "desc" }],
          select: { year: true, month: true, totalWorkingDays: true, lossOfPayDays: true },
        }),
        ctx.prisma.payrollProfile.findUnique({ where: { employeeId } }),
        ctx.prisma.bankAccount.findUnique({ where: { employeeId } }),
        ctx.prisma.identityDocument.findMany({ where: { employeeId } }),
      ]);

      const period = latest ? payPeriod(latest.year, latest.month) : null;
      return {
        lastPayrollCycle: latest && period
          ? {
              year: latest.year,
              month: latest.month,
              periodStart: period.start,
              periodEnd: period.end,
              workingDays: num(latest.totalWorkingDays),
              lossOfPayDays: num(latest.lossOfPayDays),
            }
          : null,
        payment: {
          mode: profile?.paymentMode ?? "BANK_TRANSFER",
          bankName: bank?.bankName ?? null,
          accountNumber: bank ? decrypt(bank.accountNumberCipher) : null,
          ifsc: bank?.ifsc ?? null,
          accountHolder: bank?.accountHolder ?? null,
          branch: profile?.bankBranch ?? null,
        },
        statutory: {
          pf: {
            enabled: profile?.pfEnabled ?? false,
            number: profile?.pfNumber ?? null,
            uan: profile?.uan ?? null,
            joinedAt: dayOrNull(profile?.pfJoinedAt),
            accountName: profile?.pfAccountName ?? null,
          },
          esi: { eligible: profile?.esiEligible ?? false, number: profile?.esiNumber ?? null },
          lwf: { enabled: profile?.lwfEnabled ?? false },
        },
        identityDocuments: identityDTOs(docs),
      };
    },

    mySalary: async (_: unknown, _args: unknown, ctx: GraphQLContext) => {
      requireAuth(ctx);
      const employeeId = await requireViewerEmployeeId(ctx);
      const [profile, revisions] = await Promise.all([
        ctx.prisma.payrollProfile.findUnique({ where: { employeeId }, select: { payCycle: true, taxRegime: true } }),
        listRevisions(ctx, employeeId),
      ]);
      return {
        payCycle: profile?.payCycle ?? "MONTHLY",
        taxRegime: profile?.taxRegime ?? "NEW",
        currentAnnualCompensation: revisions.find((r) => r.isCurrent)?.annualAmount ?? null,
        revisions,
      };
    },

    myPayslips: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      requireAuth(ctx);
      const { year } = parseInput(yearArgs, args);
      const employeeId = await requireViewerEmployeeId(ctx);
      const rows = await ctx.prisma.payslip.findMany({
        where: { employeeId, ...(year ? { year } : {}) },
        include: payslipInclude,
        orderBy: [{ year: "desc" }, { month: "desc" }],
      });
      return rows.map(toPayslipDTO);
    },

    myPayslipYears: async (_: unknown, _args: unknown, ctx: GraphQLContext) => {
      requireAuth(ctx);
      const employeeId = await requireViewerEmployeeId(ctx);
      const rows = await ctx.prisma.payslip.findMany({
        where: { employeeId },
        distinct: ["year"],
        select: { year: true },
        orderBy: { year: "desc" },
      });
      return rows.map((r) => r.year);
    },
  },

  Mutation: {
    setPayrollProfile: async (_: unknown, args: { employeeId?: unknown; input?: unknown }, ctx: GraphQLContext) => {
      const actor = requireRole(ctx, ...HR_ROLES);
      const { employeeId, input } = parseInput(employeeArgs(profileInput), args);
      await requireEmployee(ctx, employeeId);

      // Only keys the caller sent are written, so a partial update never wipes other fields
      const data: Record<string, unknown> = {};
      for (const [key, value] of Object.entries(input)) {
        if (value === undefined) continue;
        data[key] = key === "pfJoinedAt" ? (value ? parseDate(value as string) : null) : value;
      }

      return ctx.prisma.$transaction(async (tx) => {
        const profile = await tx.payrollProfile.upsert({
          where: { employeeId },
          create: { employeeId, ...data },
          update: data,
        });
        await writeAudit(tx, actor.id, {
          action: "employee.payroll_profile.set",
          entity: "Employee",
          entityId: employeeId,
          changes: { fields: Object.keys(data) },
        });
        return profileDTO(profile);
      });
    },

    setIdentityDocument: async (_: unknown, args: { employeeId?: unknown; input?: unknown }, ctx: GraphQLContext) => {
      const actor = requireRole(ctx, ...HR_ROLES);
      const { employeeId, input } = parseInput(employeeArgs(identityInput), args);
      await requireEmployee(ctx, employeeId);

      const number = normalizeIdentityNumber(input.type, input.number);
      const verified = input.verified === true;
      // Every save is a fresh claim: it counts as verified only if HR says so in the same request
      const data = {
        type: input.type,
        numberCipher: encrypt(number),
        numberLast4: last4(number),
        nameOnDocument: input.nameOnDocument,
        dateOfBirth: input.dateOfBirth ? parseDate(input.dateOfBirth) : null,
        parentName: input.parentName ?? null,
        address: input.address ?? null,
        gender: input.gender ?? null,
        enrollmentNumber: input.enrollmentNumber ?? null,
        fileCount: input.fileCount ?? 0,
        verified,
        verifiedAt: verified ? new Date() : null,
        verifiedById: verified ? actor.id : null,
      };

      return ctx.prisma.$transaction(async (tx) => {
        const doc = await tx.identityDocument.upsert({
          where: { employeeId_slot: { employeeId, slot: input.slot } },
          create: { ...data, employeeId, slot: input.slot },
          update: data,
        });
        // Never the number itself, only the last four
        await writeAudit(tx, actor.id, {
          action: "employee.identity_document.set",
          entity: "Employee",
          entityId: employeeId,
          changes: { slot: input.slot, type: input.type, last4: data.numberLast4, verified },
        });
        return toIdentityDTO(doc);
      });
    },

    addSalaryRevision: async (_: unknown, args: { employeeId?: unknown; input?: unknown }, ctx: GraphQLContext) => {
      const actor = requireRole(ctx, ...HR_ROLES);
      const { employeeId, input } = parseInput(employeeArgs(revisionInput), args);
      await requireEmployee(ctx, employeeId);

      const effectiveFrom = parseDate(input.effectiveFrom);
      const clash = await ctx.prisma.salaryRevision.findUnique({
        where: { employeeId_effectiveFrom: { employeeId, effectiveFrom } },
        select: { id: true },
      });
      if (clash) throw fail("A salary revision already exists for that date", "BAD_USER_INPUT");

      const annualAmount = sumAmounts(input.components.map((c) => ({ amount: c.annualAmount })));
      const created = await ctx.prisma.$transaction(async (tx) => {
        const revision = await tx.salaryRevision.create({
          data: {
            employeeId,
            effectiveFrom,
            annualAmount,
            createdById: actor.id,
            components: {
              create: input.components.map((c, sortOrder) => ({ name: c.name, annualAmount: c.annualAmount, sortOrder })),
            },
          },
        });
        await writeAudit(tx, actor.id, {
          action: "employee.salary_revision.add",
          entity: "Employee",
          entityId: employeeId,
          changes: { effectiveFrom: input.effectiveFrom, annualAmount },
        });
        return revision;
      });

      const revisions = await listRevisions(ctx, employeeId);
      return revisions.find((r) => r.id === created.id)!;
    },

    removeSalaryRevision: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      const actor = requireRole(ctx, ...HR_ROLES);
      const { id: revisionId } = parseInput(idArgs, args);
      const revision = await ctx.prisma.salaryRevision.findUnique({ where: { id: revisionId } });
      if (!revision) throw fail("Salary revision not found", "NOT_FOUND");

      await ctx.prisma.$transaction(async (tx) => {
        await tx.salaryRevision.delete({ where: { id: revisionId } });
        await writeAudit(tx, actor.id, {
          action: "employee.salary_revision.remove",
          entity: "Employee",
          entityId: revision.employeeId,
          changes: { effectiveFrom: dateOnly(revision.effectiveFrom) },
        });
      });
      return true;
    },

    publishPayslip: async (_: unknown, args: { employeeId?: unknown; input?: unknown }, ctx: GraphQLContext) => {
      const actor = requireRole(ctx, ...HR_ROLES);
      const { employeeId, input } = parseInput(employeeArgs(payslipInput), args);

      const [employee, co] = await Promise.all([
        ctx.prisma.employee.findUnique({
          where: { id: employeeId },
          include: {
            department: { select: { name: true } },
            designation: { select: { title: true } },
            payrollProfile: true,
            bankAccount: true,
            identityDocuments: { where: { slot: "PAN" } },
          },
        }),
        company(ctx),
      ]);
      if (!employee) throw fail("Employee not found", "BAD_USER_INPUT");

      const period = payPeriod(input.year, input.month);
      if (period.start > dateOnly(companyDate(new Date(), co.timezone))) {
        throw fail("Cannot publish a payslip for a month that has not started", "BAD_USER_INPUT");
      }

      const pan = employee.identityDocuments[0];
      const details = {
        companyName: co.name,
        employeeCode: employee.employeeCode,
        employeeName: `${employee.firstName} ${employee.lastName}`,
        dateJoined: dateOnly(employee.joinedAt),
        department: employee.department.name,
        designation: employee.designation.title,
        paymentMode: employee.payrollProfile?.paymentMode ?? "BANK_TRANSFER",
        bankName: employee.bankAccount?.bankName ?? null,
        ifsc: employee.bankAccount?.ifsc ?? null,
        bankAccountMasked: employee.bankAccount ? maskAccountNumber(employee.bankAccount.accountLast4) : null,
        uan: employee.payrollProfile?.uan ?? null,
        pfNumber: employee.payrollProfile?.pfNumber ?? null,
        esiNumber: employee.payrollProfile?.esiNumber ?? null,
        panMasked: pan ? maskIdentityNumber("PAN", pan.numberLast4) : null,
      };

      const lines = [
        ...input.earnings.map((l, sortOrder) => ({ kind: "EARNING" as const, name: l.name, amount: l.amount, sortOrder })),
        ...input.contributions.map((l, sortOrder) => ({ kind: "CONTRIBUTION" as const, name: l.name, amount: l.amount, sortOrder })),
      ];
      const header = {
        totalWorkingDays: input.totalWorkingDays,
        lossOfPayDays: input.lossOfPayDays,
        payableDays: round2(input.totalWorkingDays - input.lossOfPayDays),
        employeeDetails: details as Prisma.InputJsonValue,
        publishedById: actor.id,
        publishedAt: new Date(),
      };

      return ctx.prisma.$transaction(async (tx) => {
        // Republishing a month replaces its lines wholesale so a correction never leaves stale rows behind
        const payslip = await tx.payslip.upsert({
          where: { employeeId_year_month: { employeeId, year: input.year, month: input.month } },
          create: { employeeId, year: input.year, month: input.month, ...header, lines: { create: lines } },
          update: { ...header, lines: { deleteMany: {}, create: lines } },
          include: payslipInclude,
        });
        await writeAudit(tx, actor.id, {
          action: "employee.payslip.publish",
          entity: "Employee",
          entityId: employeeId,
          changes: { year: input.year, month: input.month, netPay: toPayslipDTO(payslip).netPay },
        });
        return toPayslipDTO(payslip);
      });
    },

    deletePayslip: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      const actor = requireRole(ctx, ...HR_ROLES);
      const { id: payslipId } = parseInput(idArgs, args);
      const payslip = await ctx.prisma.payslip.findUnique({ where: { id: payslipId } });
      if (!payslip) throw fail("Payslip not found", "NOT_FOUND");

      await ctx.prisma.$transaction(async (tx) => {
        await tx.payslip.delete({ where: { id: payslipId } });
        await writeAudit(tx, actor.id, {
          action: "employee.payslip.delete",
          entity: "Employee",
          entityId: payslip.employeeId,
          changes: { year: payslip.year, month: payslip.month },
        });
      });
      return true;
    },
  },
};
