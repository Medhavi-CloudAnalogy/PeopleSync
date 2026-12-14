import { randomUUID } from "node:crypto";
import { GraphQLError } from "graphql";
import { z } from "zod";
import type { GraphQLContext } from "../../context";
import { HR_ROLES, requireAuth, requireRole } from "../../../utils/guards";
import { writeAudit } from "../../../utils/audit";
import { decrypt, encrypt, last4 } from "../../../utils/crypto";
import { parseInput } from "../../../utils/validation";
import {
  createIdentityDownloadUrl,
  createIdentityUploadUrl,
  deleteIdentityObject,
  identityDocumentFileRules,
  inspectIdentityObject,
} from "../../../utils/identity-document-storage";

const dateField = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD")
  .refine((value) => {
    const date = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }, "Invalid date");
const optionalText = (max: number) =>
  z.string().trim().max(max).transform((value) => value || null).nullable().optional();

const identityInputSchema = z.object({
  slot: z.enum(["PAN", "PHOTO_ID", "ADDRESS_PROOF"]),
  type: z.enum(["PAN", "AADHAAR"]),
  number: z.string().trim().optional(),
  nameOnDocument: z.string().trim().min(1).max(150),
  dateOfBirth: dateField.nullable().optional(),
  parentName: optionalText(150),
  address: optionalText(1000),
  gender: z.enum(["MALE", "FEMALE", "OTHER"]).nullable().optional(),
  enrollmentNumber: optionalText(100),
}).strict();

const payrollInputSchema = z.object({
  paymentMode: z.enum(["BANK_TRANSFER", "CHEQUE", "CASH"]).optional(),
  bankBranch: optionalText(150),
  payCycle: z.enum(["MONTHLY", "BIWEEKLY", "WEEKLY"]).optional(),
  taxRegime: z.enum(["NEW", "OLD"]).optional(),
  pfEnabled: z.boolean().optional(),
  pfNumber: optionalText(100),
  uan: optionalText(100),
  pfJoinedAt: dateField.nullable().optional(),
  pfAccountName: optionalText(150),
  esiEligible: z.boolean().optional(),
  esiNumber: optionalText(100),
  lwfEnabled: z.boolean().optional(),
}).strict();

const uploadInputSchema = z.object({
  fileName: z.string().trim().min(1).max(200).refine(
    (value) => !/[\/\\\u0000-\u001f\u007f]/.test(value),
    "File name must not contain path separators or control characters",
  ),
  contentType: z.enum(["application/pdf", "image/jpeg", "image/png"]),
  fileSize: z.number().int().min(1).max(identityDocumentFileRules.maxFileSize),
}).strict();

const badInput = (message: string) =>
  new GraphQLError(message, { extensions: { code: "BAD_USER_INPUT" } });
const forbidden = () =>
  new GraphQLError("Forbidden", { extensions: { code: "FORBIDDEN", http: { status: 403 } } });
const isHr = (ctx: GraphQLContext) => !!ctx.user && HR_ROLES.includes(ctx.user.role);
const canReadEmployeePrivateData = (ctx: GraphQLContext, employeeUserId: string) =>
  !!ctx.user && (isHr(ctx) || (ctx.user.role === "EMPLOYEE" && ctx.user.id === employeeUserId));
const toDate = (value?: string | null) =>
  value ? new Date(`${value}T00:00:00.000Z`) : null;
const toIsoDate = (value?: Date | null) =>
  value ? value.toISOString().slice(0, 10) : null;
const normalizeIdentityNumber = (type: "PAN" | "AADHAAR", value: string) => {
  const normalized = value.replace(/\s/g, "").toUpperCase();
  const valid = type === "PAN"
    ? /^[A-Z]{5}[0-9]{4}[A-Z]$/.test(normalized)
    : /^\d{12}$/.test(normalized);
  if (!valid) {
    throw badInput(type === "PAN" ? "Enter a valid PAN number" : "Aadhaar number must contain 12 digits");
  }
  return normalized;
};
const maskNumber = (value: string | null) =>
  value ? `••••${value.slice(-4)}` : null;
const maskLast4 = (value: string | null) =>
  value ? `••••${value}` : null;
const fileKeyPrefix = (documentId: string) => `identity-documents/${documentId}/`;
const payrollIdentifierData = (value: string | null | undefined, field: "pfNumber" | "uan" | "esiNumber") =>
  value === undefined
    ? {}
    : {
        [field]: null,
        [`${field}Cipher`]: value ? encrypt(value) : null,
        [`${field}Last4`]: value ? last4(value) : null,
      };

async function requireDocumentAccess(ctx: GraphQLContext, employeeUserId: string) {
  requireAuth(ctx);
  if (!canReadEmployeePrivateData(ctx, employeeUserId)) throw forbidden();
}

export const identityPayrollResolvers = {
  Employee: {
    identityDocuments: async (
      employee: { id: string; userId: string },
      _args: unknown,
      ctx: GraphQLContext,
    ) => {
      if (!canReadEmployeePrivateData(ctx, employee.userId)) return [];
      return ctx.prisma.identityDocument.findMany({
        where: { employeeId: employee.id },
        include: { files: { orderBy: { createdAt: "desc" } } },
        orderBy: { slot: "asc" },
      });
    },
    payrollProfile: async (
      employee: { id: string; userId: string },
      _args: unknown,
      ctx: GraphQLContext,
    ) => {
      if (!canReadEmployeePrivateData(ctx, employee.userId)) return null;
      return ctx.prisma.payrollProfile.findUnique({
        where: { employeeId: employee.id },
        include: { employee: { select: { userId: true } } },
      });
    },
  },

  IdentityDocument: {
    number: (document: { numberCipher: string }, _args: unknown, ctx: GraphQLContext) =>
      isHr(ctx) ? decrypt(document.numberCipher) : null,
    dateOfBirth: (document: { dateOfBirth: Date | null }) => toIsoDate(document.dateOfBirth),
    verifiedAt: (document: { verifiedAt: Date | null }) => document.verifiedAt?.toISOString() ?? null,
  },

  IdentityDocumentFile: {
    createdAt: (file: { createdAt: Date }) => file.createdAt.toISOString(),
  },

  PayrollProfile: {
    pfJoinedAt: (profile: { pfJoinedAt: Date | null }) => toIsoDate(profile.pfJoinedAt),
    pfNumber: (profile: { pfNumber: string | null; pfNumberCipher: string | null; pfNumberLast4: string | null }, _args: unknown, ctx: GraphQLContext) =>
      isHr(ctx)
        ? profile.pfNumberCipher ? decrypt(profile.pfNumberCipher) : profile.pfNumber
        : maskLast4(profile.pfNumberLast4) ?? maskNumber(profile.pfNumber),
    uan: (profile: { uan: string | null; uanCipher: string | null; uanLast4: string | null }, _args: unknown, ctx: GraphQLContext) =>
      isHr(ctx)
        ? profile.uanCipher ? decrypt(profile.uanCipher) : profile.uan
        : maskLast4(profile.uanLast4) ?? maskNumber(profile.uan),
    esiNumber: (profile: { esiNumber: string | null; esiNumberCipher: string | null; esiNumberLast4: string | null }, _args: unknown, ctx: GraphQLContext) =>
      isHr(ctx)
        ? profile.esiNumberCipher ? decrypt(profile.esiNumberCipher) : profile.esiNumber
        : maskLast4(profile.esiNumberLast4) ?? maskNumber(profile.esiNumber),
  },

  Mutation: {
    saveIdentityDocument: async (
      _: unknown,
      args: { employeeId: string; input?: unknown },
      ctx: GraphQLContext,
    ) => {
      const actor = requireRole(ctx, ...HR_ROLES);
      const input = parseInput(identityInputSchema, args.input);
      if ((input.slot === "PAN") !== (input.type === "PAN")) {
        throw badInput("PAN documents must use the PAN slot; Aadhaar documents use the Photo ID or Address Proof slot");
      }
      const number = input.number === undefined
        ? undefined
        : normalizeIdentityNumber(input.type, input.number);

      const employee = await ctx.prisma.employee.findUnique({
        where: { id: args.employeeId },
        select: { id: true },
      });
      if (!employee) throw badInput("Employee not found");

      const existing = await ctx.prisma.identityDocument.findUnique({
        where: { employeeId_slot: { employeeId: args.employeeId, slot: input.slot } },
        select: { id: true, numberCipher: true, numberLast4: true },
      });
      if (input.number === undefined && !existing) {
        throw badInput("An identity number is required when adding a document");
      }
      const numberCipher = number === undefined
        ? existing?.numberCipher
        : encrypt(number);
      const numberLast4 = number === undefined
        ? existing?.numberLast4
        : last4(number);
      if (!numberCipher || !numberLast4) {
        throw badInput("An identity number is required when adding a document");
      }
      const dateOfBirth = input.dateOfBirth === undefined
        ? undefined
        : toDate(input.dateOfBirth);
      const data = {
        type: input.type,
        nameOnDocument: input.nameOnDocument,
        ...(input.dateOfBirth !== undefined && { dateOfBirth }),
        ...(input.parentName !== undefined && { parentName: input.parentName }),
        ...(input.address !== undefined && { address: input.address }),
        ...(input.gender !== undefined && { gender: input.gender }),
        ...(input.enrollmentNumber !== undefined && { enrollmentNumber: input.enrollmentNumber }),
        ...(number !== undefined && { numberCipher: encrypt(number), numberLast4: last4(number) }),
        verified: false,
        verifiedAt: null,
        verifiedById: null,
      };

      return ctx.prisma.$transaction(async (tx) => {
        const document = await tx.identityDocument.upsert({
          where: { employeeId_slot: { employeeId: args.employeeId, slot: input.slot } },
          create: {
            employeeId: args.employeeId,
            slot: input.slot,
            type: input.type,
            numberCipher,
            numberLast4,
            nameOnDocument: input.nameOnDocument,
            dateOfBirth: dateOfBirth ?? null,
            parentName: input.parentName ?? null,
            address: input.address ?? null,
            gender: input.gender ?? null,
            enrollmentNumber: input.enrollmentNumber ?? null,
          },
          update: data,
          include: { files: { orderBy: { createdAt: "desc" } } },
        });
        await writeAudit(tx, actor.id, {
          action: "employee.identity_document.save",
          entity: "Employee",
          entityId: args.employeeId,
          changes: { slot: input.slot, type: input.type, fields: Object.keys(input).filter((key) => key !== "number") },
        });
        return document;
      });
    },

    verifyIdentityDocument: async (
      _: unknown,
      args: { id: string; verified: boolean },
      ctx: GraphQLContext,
    ) => {
      const actor = requireRole(ctx, ...HR_ROLES);
      const document = await ctx.prisma.identityDocument.findUnique({
        where: { id: args.id },
        select: { id: true, employeeId: true },
      });
      if (!document) throw badInput("Identity document not found");
      return ctx.prisma.$transaction(async (tx) => {
        const updated = await tx.identityDocument.update({
          where: { id: args.id },
          data: {
            verified: args.verified,
            verifiedAt: args.verified ? new Date() : null,
            verifiedById: args.verified ? actor.id : null,
          },
          include: { files: { orderBy: { createdAt: "desc" } } },
        });
        await writeAudit(tx, actor.id, {
          action: args.verified ? "employee.identity_document.verify" : "employee.identity_document.unverify",
          entity: "Employee",
          entityId: document.employeeId,
          changes: { slot: updated.slot, verified: args.verified },
        });
        return updated;
      });
    },

    createIdentityDocumentUploadUrl: async (
      _: unknown,
      args: { documentId: string; fileName: string; contentType: string; fileSize: number },
      ctx: GraphQLContext,
    ) => {
      requireRole(ctx, ...HR_ROLES);
      const input = parseInput(uploadInputSchema, {
        fileName: args.fileName,
        contentType: args.contentType,
        fileSize: args.fileSize,
      });
      const document = await ctx.prisma.identityDocument.findUnique({
        where: { id: args.documentId },
        select: { id: true },
      });
      if (!document) throw badInput("Identity document not found");
      const objectKey = `${fileKeyPrefix(document.id)}${randomUUID()}`;
      const uploadUrl = await createIdentityUploadUrl(objectKey, input.contentType, input.fileSize);
      return { uploadUrl, objectKey };
    },

    registerIdentityDocumentFile: async (
      _: unknown,
      args: { documentId: string; objectKey: string; fileName: string; contentType: string; fileSize: number },
      ctx: GraphQLContext,
    ) => {
      const actor = requireRole(ctx, ...HR_ROLES);
      const input = parseInput(uploadInputSchema, {
        fileName: args.fileName,
        contentType: args.contentType,
        fileSize: args.fileSize,
      });
      if (!args.objectKey.startsWith(fileKeyPrefix(args.documentId))) {
        throw badInput("Upload key does not match the identity document");
      }
      const document = await ctx.prisma.identityDocument.findUnique({
        where: { id: args.documentId },
        select: { id: true, employeeId: true },
      });
      if (!document) throw badInput("Identity document not found");

      const uploaded = await inspectIdentityObject(args.objectKey);
      if (uploaded.ContentLength !== input.fileSize || uploaded.ContentType !== input.contentType) {
        throw badInput("Uploaded file metadata does not match the upload request");
      }

      const file = await ctx.prisma.$transaction(async (tx) => {
        const created = await tx.identityDocumentFile.create({
          data: {
            identityDocumentId: document.id,
            objectKey: args.objectKey,
            fileName: input.fileName,
            contentType: input.contentType,
            fileSize: input.fileSize,
            uploadedById: actor.id,
          },
        });
        await tx.identityDocument.update({
          where: { id: document.id },
          data: { fileCount: { increment: 1 } },
        });
        await writeAudit(tx, actor.id, {
          action: "employee.identity_document.file_add",
          entity: "Employee",
          entityId: document.employeeId,
          changes: { fileCountChanged: 1 },
        });
        return created;
      });
      return file;
    },

    getIdentityDocumentDownloadUrl: async (
      _: unknown,
      args: { fileId: string },
      ctx: GraphQLContext,
    ) => {
      requireAuth(ctx);
      const file = await ctx.prisma.identityDocumentFile.findUnique({
        where: { id: args.fileId },
        include: { identityDocument: { include: { employee: { select: { userId: true } } } } },
      });
      if (!file) throw badInput("Identity document file not found");
      await requireDocumentAccess(ctx, file.identityDocument.employee.userId);
      return { downloadUrl: await createIdentityDownloadUrl(file.objectKey, file.fileName) };
    },

    removeIdentityDocumentFile: async (
      _: unknown,
      args: { fileId: string },
      ctx: GraphQLContext,
    ) => {
      const actor = requireRole(ctx, ...HR_ROLES);
      const file = await ctx.prisma.identityDocumentFile.findUnique({
        where: { id: args.fileId },
        include: { identityDocument: { select: { id: true, employeeId: true } } },
      });
      if (!file) throw badInput("Identity document file not found");
      await deleteIdentityObject(file.objectKey);

      await ctx.prisma.$transaction(async (tx) => {
        await tx.identityDocumentFile.delete({ where: { id: file.id } });
        await tx.identityDocument.update({
          where: { id: file.identityDocument.id },
          data: { fileCount: { decrement: 1 } },
        });
        await writeAudit(tx, actor.id, {
          action: "employee.identity_document.file_remove",
          entity: "Employee",
          entityId: file.identityDocument.employeeId,
          changes: { fileCountChanged: -1 },
        });
      });
      return true;
    },

    upsertPayrollProfile: async (
      _: unknown,
      args: { employeeId: string; input?: unknown },
      ctx: GraphQLContext,
    ) => {
      const actor = requireRole(ctx, ...HR_ROLES);
      const input = parseInput(payrollInputSchema, args.input);
      const employee = await ctx.prisma.employee.findUnique({
        where: { id: args.employeeId },
        select: { id: true },
      });
      if (!employee) throw badInput("Employee not found");

      const update = {
        ...(input.paymentMode !== undefined && { paymentMode: input.paymentMode }),
        ...(input.bankBranch !== undefined && { bankBranch: input.bankBranch }),
        ...(input.payCycle !== undefined && { payCycle: input.payCycle }),
        ...(input.taxRegime !== undefined && { taxRegime: input.taxRegime }),
        ...(input.pfEnabled !== undefined && { pfEnabled: input.pfEnabled }),
        ...payrollIdentifierData(input.pfNumber, "pfNumber"),
        ...payrollIdentifierData(input.uan, "uan"),
        ...(input.pfJoinedAt !== undefined && { pfJoinedAt: toDate(input.pfJoinedAt) }),
        ...(input.pfAccountName !== undefined && { pfAccountName: input.pfAccountName }),
        ...(input.esiEligible !== undefined && { esiEligible: input.esiEligible }),
        ...payrollIdentifierData(input.esiNumber, "esiNumber"),
        ...(input.lwfEnabled !== undefined && { lwfEnabled: input.lwfEnabled }),
      };
      const profile = await ctx.prisma.$transaction(async (tx) => {
        const saved = await tx.payrollProfile.upsert({
          where: { employeeId: args.employeeId },
          create: {
            employeeId: args.employeeId,
            paymentMode: input.paymentMode ?? "BANK_TRANSFER",
            bankBranch: input.bankBranch ?? null,
            payCycle: input.payCycle ?? "MONTHLY",
            taxRegime: input.taxRegime ?? "NEW",
            pfEnabled: input.pfEnabled ?? false,
            pfNumber: null,
            pfNumberCipher: input.pfNumber ? encrypt(input.pfNumber) : null,
            pfNumberLast4: input.pfNumber ? last4(input.pfNumber) : null,
            uan: null,
            uanCipher: input.uan ? encrypt(input.uan) : null,
            uanLast4: input.uan ? last4(input.uan) : null,
            pfJoinedAt: toDate(input.pfJoinedAt),
            pfAccountName: input.pfAccountName ?? null,
            esiEligible: input.esiEligible ?? false,
            esiNumber: null,
            esiNumberCipher: input.esiNumber ? encrypt(input.esiNumber) : null,
            esiNumberLast4: input.esiNumber ? last4(input.esiNumber) : null,
            lwfEnabled: input.lwfEnabled ?? false,
          },
          update,
          include: { employee: { select: { userId: true } } },
        });
        await writeAudit(tx, actor.id, {
          action: "employee.payroll_profile.upsert",
          entity: "Employee",
          entityId: args.employeeId,
          changes: { fields: Object.keys(input) },
        });
        return saved;
      });
      return profile;
    },
  },
};
