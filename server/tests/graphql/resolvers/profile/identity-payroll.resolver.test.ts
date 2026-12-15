import { beforeEach, describe, expect, it, vi } from "vitest";

const storage = vi.hoisted(() => ({
  createIdentityUploadUrl: vi.fn(),
  createIdentityDownloadUrl: vi.fn(),
  deleteIdentityObject: vi.fn(),
  inspectIdentityObject: vi.fn(),
}));

vi.mock("../../../../src/config", () => ({
  default: {
    bankEncryptionKey: Buffer.alloc(32).toString("base64"),
  },
}));
vi.mock("../../../../src/utils/identity-document-storage", () => ({
  ...storage,
  identityDocumentFileRules: { maxFileSize: 10 * 1024 * 1024 },
}));

import { identityPayrollResolvers } from "../../../../src/graphql/resolvers/profile/identity-payroll.resolver";
import { encrypt } from "../../../../src/utils/crypto";
import { codeOf, createPrismaMock, ctxFor, run } from "../../../helpers/attorg-mocks";

const { prisma, reset } = createPrismaMock();
const employeeFields = identityPayrollResolvers.Employee;
const documentFields = identityPayrollResolvers.IdentityDocument;
const payrollFields = identityPayrollResolvers.PayrollProfile;
const mutations = identityPayrollResolvers.Mutation;

beforeEach(() => {
  reset();
  storage.createIdentityUploadUrl.mockReset().mockResolvedValue("https://s3.example/upload");
  storage.createIdentityDownloadUrl.mockReset().mockResolvedValue("https://s3.example/download");
  storage.deleteIdentityObject.mockReset().mockResolvedValue(undefined);
  storage.inspectIdentityObject.mockReset().mockResolvedValue({
    ContentLength: 1024,
    ContentType: "application/pdf",
  });
});

describe("identity and payroll private reads", () => {
  it("allows employees to read only their own identity and payroll records", async () => {
    prisma.identityDocument.findMany.mockResolvedValue([{ id: "doc-1" }]);
    prisma.payrollProfile.findUnique.mockResolvedValue({ id: "payroll-1" });

    const ownDocuments = await employeeFields.identityDocuments(
      { id: "employee-1", userId: "user-1" },
      {},
      ctxFor(prisma, "EMPLOYEE", { userId: "user-1" }),
    );
    const otherDocuments = await employeeFields.identityDocuments(
      { id: "employee-2", userId: "user-2" },
      {},
      ctxFor(prisma, "EMPLOYEE", { userId: "user-1" }),
    );
    const managerDocuments = await employeeFields.identityDocuments(
      { id: "employee-1", userId: "user-1" },
      {},
      ctxFor(prisma, "MANAGER", { userId: "user-1" }),
    );
    const otherPayroll = await employeeFields.payrollProfile(
      { id: "employee-2", userId: "user-2" },
      {},
      ctxFor(prisma, "MANAGER", { userId: "manager-1" }),
    );

    expect(ownDocuments).toEqual([{ id: "doc-1" }]);
    expect(otherDocuments).toEqual([]);
    expect(managerDocuments).toEqual([]);
    expect(otherPayroll).toBeNull();
    expect(prisma.identityDocument.findMany).toHaveBeenCalledTimes(1);
    expect(prisma.payrollProfile.findUnique).not.toHaveBeenCalled();
  });

  it("returns full encrypted identifiers only to HR roles", async () => {
    const numberCipher = encrypt("ABCDE1234F");
    const payrollCipher = encrypt("PF-9876543210");

    expect(await documentFields.number(
      { numberCipher },
      {},
      ctxFor(prisma, "EMPLOYEE", { userId: "employee-1" }),
    )).toBeNull();
    expect(await documentFields.number(
      { numberCipher },
      {},
      ctxFor(prisma, "HR", { userId: "hr-1" }),
    )).toBe("ABCDE1234F");
    expect(await payrollFields.pfNumber(
      {
        pfNumber: null,
        pfNumberCipher: payrollCipher,
        pfNumberLast4: "3210",
      },
      {},
      ctxFor(prisma, "EMPLOYEE", { userId: "employee-1" }),
    )).toBe("••••3210");
    expect(await payrollFields.pfNumber(
      {
        pfNumber: null,
        pfNumberCipher: payrollCipher,
        pfNumberLast4: "3210",
      },
      {},
      ctxFor(prisma, "ADMIN", { userId: "admin-1" }),
    )).toBe("PF-9876543210");
  });
});

describe("identity document writes", () => {
  it("encrypts identity numbers and restricts writes to HR", async () => {
    prisma.employee.findUnique.mockResolvedValue({ id: "employee-1" });

    await run(mutations.saveIdentityDocument, {
      employeeId: "employee-1",
      input: {
        slot: "PAN",
        type: "PAN",
        number: "ABCDE1234F",
        nameOnDocument: "Alex Example",
      },
    }, ctxFor(prisma, "HR", { userId: "hr-1" }));

    expect(prisma.identityDocument.upsert).toHaveBeenCalledWith(expect.objectContaining({
      create: expect.objectContaining({
        numberCipher: expect.not.stringContaining("ABCDE1234F"),
        numberLast4: "234F",
      }),
    }));

    expect(await codeOf(run(mutations.saveIdentityDocument, {
      employeeId: "employee-1",
      input: {
        slot: "PAN",
        type: "PAN",
        number: "ABCDE1234F",
        nameOnDocument: "Alex Example",
      },
    }, ctxFor(prisma, "MANAGER")))).toBe("FORBIDDEN");
  });

  it("rejects mismatched document slots and invalid identity numbers", async () => {
    const context = ctxFor(prisma, "ADMIN");

    expect(await codeOf(run(mutations.saveIdentityDocument, {
      employeeId: "employee-1",
      input: { slot: "PHOTO_ID", type: "PAN", number: "ABCDE1234F", nameOnDocument: "Alex" },
    }, context))).toBe("BAD_USER_INPUT");
    expect(await codeOf(run(mutations.saveIdentityDocument, {
      employeeId: "employee-1",
      input: { slot: "PAN", type: "PAN", number: "invalid", nameOnDocument: "Alex" },
    }, context))).toBe("BAD_USER_INPUT");
    expect(prisma.employee.findUnique).not.toHaveBeenCalled();
  });
});

describe("identity-file uploads", () => {
  const uploadArgs = {
    documentId: "document-1",
    fileName: "identity.pdf",
    contentType: "application/pdf",
    fileSize: 1024,
  };

  it("accepts upload signing input and keeps it HR-only", async () => {
    prisma.identityDocument.findUnique.mockResolvedValue({ id: "document-1" });

    const result = await run(
      mutations.createIdentityDocumentUploadUrl,
      uploadArgs,
      ctxFor(prisma, "HR", { userId: "hr-1" }),
    );

    expect(result.uploadUrl).toBe("https://s3.example/upload");
    expect(result.objectKey).toMatch(/^identity-documents\/document-1\//);
    expect(storage.createIdentityUploadUrl).toHaveBeenCalledWith(
      result.objectKey,
      "application/pdf",
      1024,
    );
    expect(await codeOf(run(
      mutations.createIdentityDocumentUploadUrl,
      uploadArgs,
      ctxFor(prisma, "MANAGER"),
    ))).toBe("FORBIDDEN");
  });

  it("rejects upload metadata that does not match the stored S3 object", async () => {
    prisma.identityDocument.findUnique.mockResolvedValue({ id: "document-1", employeeId: "employee-1" });
    storage.inspectIdentityObject.mockResolvedValue({
      ContentLength: 2048,
      ContentType: "application/pdf",
    });

    expect(await codeOf(run(mutations.registerIdentityDocumentFile, {
      ...uploadArgs,
      objectKey: "identity-documents/document-1/upload-1",
    }, ctxFor(prisma, "ADMIN", { userId: "admin-1" })))).toBe("BAD_USER_INPUT");
    expect(prisma.identityDocumentFile.create).not.toHaveBeenCalled();
  });

  it("allows employees to download their own files but denies managers", async () => {
    prisma.identityDocumentFile.findUnique.mockResolvedValue({
      id: "file-1",
      objectKey: "identity-documents/document-1/file-1",
      fileName: "identity.pdf",
      identityDocument: { employee: { userId: "employee-user" } },
    });

    const result = await run(mutations.getIdentityDocumentDownloadUrl, {
      fileId: "file-1",
    }, ctxFor(prisma, "EMPLOYEE", { userId: "employee-user" }));

    expect(result).toEqual({ downloadUrl: "https://s3.example/download" });
    expect(storage.createIdentityDownloadUrl).toHaveBeenCalledWith(
      "identity-documents/document-1/file-1",
      "identity.pdf",
    );
    expect(await codeOf(run(mutations.getIdentityDocumentDownloadUrl, {
      fileId: "file-1",
    }, ctxFor(prisma, "MANAGER", { userId: "employee-user" })))).toBe("FORBIDDEN");
  });
});

describe("payroll writes", () => {
  it("encrypts statutory identifiers and restricts edits to HR", async () => {
    prisma.employee.findUnique.mockResolvedValue({ id: "employee-1" });

    await run(mutations.upsertPayrollProfile, {
      employeeId: "employee-1",
      input: {
        pfNumber: "PF-1234567890",
        uan: "UAN-9876543210",
        esiNumber: "ESI-0123456789",
      },
    }, ctxFor(prisma, "ADMIN", { userId: "admin-1" }));

    expect(prisma.payrollProfile.upsert).toHaveBeenCalledWith(expect.objectContaining({
      create: expect.objectContaining({
        pfNumber: null,
        pfNumberCipher: expect.not.stringContaining("PF-1234567890"),
        pfNumberLast4: "7890",
        uan: null,
        uanCipher: expect.not.stringContaining("UAN-9876543210"),
        uanLast4: "3210",
        esiNumber: null,
        esiNumberCipher: expect.not.stringContaining("ESI-0123456789"),
        esiNumberLast4: "6789",
      }),
    }));

    expect(await codeOf(run(mutations.upsertPayrollProfile, {
      employeeId: "employee-1",
      input: { pfNumber: "PF-1234567890" },
    }, ctxFor(prisma, "EMPLOYEE", { userId: "employee-1" })))).toBe("FORBIDDEN");
  });
});
