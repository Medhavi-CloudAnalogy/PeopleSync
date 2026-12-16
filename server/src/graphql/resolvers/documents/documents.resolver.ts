import { randomUUID } from "node:crypto";
import { GraphQLError } from "graphql";
import type { Prisma, StoredDocumentScope } from "@prisma/client";
import { z } from "zod";
import type { GraphQLContext } from "../../context";
import { HR_ROLES, requireAuth } from "../../../utils/guards";
import { writeAudit } from "../../../utils/audit";
import { parseInput } from "../../../utils/validation";
import {
  createStoredDocumentDownloadUrl,
  createStoredDocumentUploadUrl,
  deleteStoredDocumentObject,
  inspectStoredDocumentObject,
  storedDocumentFileRules,
  validateStoredDocumentFile,
} from "../../../utils/identity-document-storage";

const badInput = (message: string) =>
  new GraphQLError(message, { extensions: { code: "BAD_USER_INPUT" } });
const forbidden = () =>
  new GraphQLError("Forbidden", { extensions: { code: "FORBIDDEN", http: { status: 403 } } });
const isHr = (ctx: GraphQLContext) => !!ctx.user && HR_ROLES.includes(ctx.user.role);

const targetSchema = z.discriminatedUnion("scope", [
  z.object({ scope: z.literal("COMPANY") }).strict(),
  z.object({ scope: z.literal("DEPARTMENT"), departmentId: z.string().min(1).max(50) }).strict(),
  z.object({ scope: z.literal("BUSINESS_UNIT"), businessUnitId: z.string().min(1).max(50) }).strict(),
  z.object({ scope: z.literal("EMPLOYEE"), employeeId: z.string().min(1).max(50) }).strict(),
]);

const fileInputSchema = z.object({
  fileName: z.string().trim().min(1).max(200).refine(
    (value) => !/[\/\\\u0000-\u001f\u007f]/.test(value),
    "File name must not contain path separators or control characters",
  ),
  contentType: z.string().refine(
    (value) => storedDocumentFileRules.allowedContentTypes.includes(value),
    "Unsupported document file type",
  ),
  fileSize: z.number().int().min(1).max(storedDocumentFileRules.maxFileSize),
}).strict();

type Target = z.infer<typeof targetSchema>;

type ResolvedTarget = {
  scope: StoredDocumentScope;
  companyId: string;
  employeeId: string | null;
  departmentId: string | null;
  businessUnitId: string | null;
  targetId: string;
  keyPrefix: string;
};

async function companyId(ctx: GraphQLContext) {
  const company = await ctx.prisma.company.findFirst({ select: { id: true } });
  if (!company) throw new GraphQLError("Company is not set up", { extensions: { code: "NOT_FOUND" } });
  return company.id;
}

async function viewerEmployee(ctx: GraphQLContext) {
  const employeeId = await ctx.getViewerEmployeeId();
  if (!employeeId) throw badInput("Your account is not linked to an employee profile");
  return ctx.prisma.employee.findUnique({
    where: { id: employeeId },
    select: { id: true, userId: true, departmentId: true, businessUnitId: true },
  });
}

async function resolveTarget(ctx: GraphQLContext, rawTarget: unknown, forWrite: boolean): Promise<ResolvedTarget> {
  const user = requireAuth(ctx);
  const target = parseInput(targetSchema, rawTarget) as Target;
  const tenantId = await companyId(ctx);
  const hr = isHr(ctx);
  let employeeId: string | null = null;
  let departmentId: string | null = null;
  let businessUnitId: string | null = null;
  let targetId = tenantId;

  if (target.scope === "EMPLOYEE") {
    const employee = await ctx.prisma.employee.findUnique({
      where: { id: target.employeeId },
      select: { id: true, userId: true },
    });
    if (!employee) throw badInput("Employee not found");
    if (!hr && employee.userId !== user.id) throw forbidden();
    employeeId = employee.id;
    targetId = employee.id;
  } else if (target.scope === "DEPARTMENT") {
    departmentId = target.departmentId;
    if (!hr) {
      if (forWrite) throw forbidden();
      const employee = await viewerEmployee(ctx);
      if (!employee || employee.departmentId !== departmentId) throw forbidden();
    } else {
      const department = await ctx.prisma.department.findUnique({
        where: { id: departmentId },
        select: { id: true },
      });
      if (!department) throw badInput("Department not found");
    }
    targetId = departmentId;
  } else if (target.scope === "BUSINESS_UNIT") {
    businessUnitId = target.businessUnitId;
    if (!hr) {
      if (forWrite) throw forbidden();
      const employee = await viewerEmployee(ctx);
      if (!employee || employee.businessUnitId !== businessUnitId) throw forbidden();
    } else {
      const businessUnit = await ctx.prisma.businessUnit.findUnique({
        where: { id: businessUnitId },
        select: { id: true },
      });
      if (!businessUnit) throw badInput("Business unit not found");
    }
    targetId = businessUnitId;
  } else if (forWrite && !hr) {
    throw forbidden();
  }

  return {
    scope: target.scope,
    companyId: tenantId,
    employeeId,
    departmentId,
    businessUnitId,
    targetId,
    keyPrefix: `stored-documents/${target.scope.toLowerCase()}/${targetId}/`,
  };
}

function targetWhere(target: ResolvedTarget): Prisma.StoredDocumentWhereInput {
  return {
    companyId: target.companyId,
    scope: target.scope,
    employeeId: target.employeeId,
    departmentId: target.departmentId,
    businessUnitId: target.businessUnitId,
  };
}

function targetData(target: ResolvedTarget) {
  return {
    companyId: target.companyId,
    scope: target.scope,
    employeeId: target.employeeId,
    departmentId: target.departmentId,
    businessUnitId: target.businessUnitId,
  };
}

async function canReadDocument(
  ctx: GraphQLContext,
  file: {
    scope: StoredDocumentScope;
    employee: { userId: string } | null;
    departmentId: string | null;
    businessUnitId: string | null;
  },
) {
  const user = requireAuth(ctx);
  if (isHr(ctx) || file.scope === "COMPANY") return true;
  if (file.scope === "EMPLOYEE") return file.employee?.userId === user.id;
  const employee = await viewerEmployee(ctx);
  if (!employee) return false;
  if (file.scope === "DEPARTMENT") return employee.departmentId === file.departmentId;
  return employee.businessUnitId !== null && employee.businessUnitId === file.businessUnitId;
}

async function requireDocumentRead(ctx: GraphQLContext, file: Parameters<typeof canReadDocument>[1]) {
  if (!(await canReadDocument(ctx, file))) throw forbidden();
}

export const documentsResolvers = {
  Query: {
    storedDocuments: async (_: unknown, args: { target: unknown }, ctx: GraphQLContext) => {
      const target = await resolveTarget(ctx, args.target, false);
      return ctx.prisma.storedDocument.findMany({
        where: targetWhere(target),
        orderBy: { createdAt: "desc" },
      });
    },
  },
  Mutation: {
    createStoredDocumentUploadUrl: async (
      _: unknown,
      args: { target: unknown; fileName: string; contentType: string; fileSize: number },
      ctx: GraphQLContext,
    ) => {
      requireAuth(ctx);
      const target = await resolveTarget(ctx, args.target, true);
      const input = parseInput(fileInputSchema, {
        fileName: args.fileName,
        contentType: args.contentType,
        fileSize: args.fileSize,
      });
      validateStoredDocumentFile(input.contentType, input.fileSize);
      const objectKey = `${target.keyPrefix}${randomUUID()}`;
      const uploadUrl = await createStoredDocumentUploadUrl(objectKey, input.contentType, input.fileSize);
      return { uploadUrl, objectKey };
    },

    registerStoredDocument: async (
      _: unknown,
      args: { target: unknown; objectKey: string; fileName: string; contentType: string; fileSize: number },
      ctx: GraphQLContext,
    ) => {
      const actor = requireAuth(ctx);
      const target = await resolveTarget(ctx, args.target, true);
      const input = parseInput(fileInputSchema, {
        fileName: args.fileName,
        contentType: args.contentType,
        fileSize: args.fileSize,
      });
      validateStoredDocumentFile(input.contentType, input.fileSize);
      if (!args.objectKey.startsWith(target.keyPrefix)) {
        throw badInput("Upload key does not match the document target");
      }

      const uploaded = await inspectStoredDocumentObject(args.objectKey);
      if (uploaded.ContentLength !== input.fileSize || uploaded.ContentType !== input.contentType) {
        throw badInput("Uploaded file metadata does not match the upload request");
      }

      return ctx.prisma.$transaction(async (tx) => {
        const document = await tx.storedDocument.create({
          data: {
            ...targetData(target),
            objectKey: args.objectKey,
            fileName: input.fileName,
            contentType: input.contentType,
            fileSize: input.fileSize,
            uploadedById: actor.id,
          },
        });
        await writeAudit(tx, actor.id, {
          action: "document.upload",
          entity: "StoredDocument",
          entityId: document.id,
          changes: { scope: target.scope, targetId: target.targetId, fileName: input.fileName },
        });
        return document;
      });
    },

    getStoredDocumentDownloadUrl: async (_: unknown, args: { fileId: string }, ctx: GraphQLContext) => {
      requireAuth(ctx);
      const file = await ctx.prisma.storedDocument.findUnique({
        where: { id: args.fileId },
        include: { employee: { select: { userId: true } } },
      });
      if (!file) throw badInput("Stored document not found");
      await requireDocumentRead(ctx, file);
      return { downloadUrl: await createStoredDocumentDownloadUrl(file.objectKey, file.fileName) };
    },

    removeStoredDocument: async (_: unknown, args: { fileId: string }, ctx: GraphQLContext) => {
      const actor = requireAuth(ctx);
      const file = await ctx.prisma.storedDocument.findUnique({
        where: { id: args.fileId },
        include: { employee: { select: { userId: true } } },
      });
      if (!file) throw badInput("Stored document not found");
      if (!isHr(ctx) && !(file.scope === "EMPLOYEE" && file.employee?.userId === actor.id)) {
        throw forbidden();
      }

      await deleteStoredDocumentObject(file.objectKey);
      await ctx.prisma.$transaction(async (tx) => {
        await tx.storedDocument.delete({ where: { id: file.id } });
        await writeAudit(tx, actor.id, {
          action: "document.remove",
          entity: "StoredDocument",
          entityId: file.id,
          changes: { scope: file.scope, fileName: file.fileName },
        });
      });
      return true;
    },
  },
};
