import { randomBytes } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";

const config = vi.hoisted(() => ({ bankEncryptionKey: "" }));
vi.mock("../../../../src/config", () => ({ default: config }));

import { bankAccountResolvers } from "../../../../src/graphql/resolvers/employee/bank-account.resolver";
import { decrypt } from "../../../../src/utils/crypto";
import { codeOf, createPrismaMock, ctxFor, failure, run } from "../../../helpers/attorg-mocks";

const { prisma, reset } = createPrismaMock();
const M = bankAccountResolvers.Mutation;

const validInput = (over: Record<string, unknown> = {}) => ({
  accountHolder: "Bob Ray",
  bankName: "Demo Bank",
  ifsc: "abcd0123456",
  accountNumber: "123456789012",
  ...over,
});

beforeEach(() => {
  config.bankEncryptionKey = randomBytes(32).toString("base64");
  reset();
});

describe("Employee.bankAccount", () => {
  const resolve = (role: string | null, e = { id: "e2", userId: "u2" }, opts = {}) =>
    bankAccountResolvers.Employee.bankAccount(e, {}, ctxFor(prisma, role, opts));

  it("is hidden when not authenticated", async () => {
    expect(await resolve(null)).toBeNull();
    expect(prisma.bankAccount.findUnique).not.toHaveBeenCalled();
  });

  it.each(["EMPLOYEE", "MANAGER"])("is hidden from another user with role %s", async (role) => {
    expect(await resolve(role, { id: "e2", userId: "u2" }, { userId: "someone" })).toBeNull();
    expect(prisma.bankAccount.findUnique).not.toHaveBeenCalled();
  });

  it.each(["HR", "ADMIN", "SUPER_ADMIN"])("is visible to %s", async (role) => {
    prisma.bankAccount.findUnique.mockResolvedValue({ id: "b1" });
    expect(await resolve(role)).toEqual({ id: "b1" });
    expect(prisma.bankAccount.findUnique).toHaveBeenCalledWith({ where: { employeeId: "e2" } });
  });

  it("is visible to the account owner", async () => {
    prisma.bankAccount.findUnique.mockResolvedValue({ id: "b1" });
    expect(await resolve("EMPLOYEE", { id: "e2", userId: "u2" }, { userId: "u2" })).toEqual({ id: "b1" });
  });
});

describe("BankAccount.accountNumber", () => {
  it("decrypts the stored cipher text", async () => {
    let cipher = "";
    prisma.employee.findUnique.mockResolvedValue({ id: "e2", userId: "u2" });
    prisma.bankAccount.upsert.mockImplementation(async ({ create }) => {
      cipher = create.accountNumberCipher;
      return { ...create };
    });
    await run(M.setBankAccount, { employeeId: "e2", input: validInput() }, ctxFor(prisma, "HR"));

    expect(bankAccountResolvers.BankAccount.accountNumber({ accountNumberCipher: cipher })).toBe("123456789012");
  });

  it("throws on corrupted cipher text instead of returning garbage", () => {
    expect(() => bankAccountResolvers.BankAccount.accountNumber({ accountNumberCipher: "garbage" })).toThrow();
  });
});

describe("setBankAccount", () => {
  const set = (args: unknown, role: string | null = "HR", opts = {}) =>
    run(M.setBankAccount, args, ctxFor(prisma, role, opts));

  beforeEach(() => {
    prisma.employee.findUnique.mockResolvedValue({ id: "e2", userId: "u2" });
    prisma.bankAccount.upsert.mockImplementation(async ({ create }) => ({ id: "b1", ...create }));
  });

  it("requires authentication", async () => {
    expect(await codeOf(set({ employeeId: "e2", input: validInput() }, null))).toBe("UNAUTHENTICATED");
  });

  it.each([
    ["a blank holder", { accountHolder: "  " }],
    ["a blank bank name", { bankName: "" }],
    ["an IFSC that is too short", { ifsc: "ABCD012" }],
    ["an IFSC without the zero in position 5", { ifsc: "ABCD1123456" }],
    ["an account number with letters", { accountNumber: "12345ABC" }],
    ["an account number that is too short", { accountNumber: "12345" }],
    ["an account number that is too long", { accountNumber: "1".repeat(21) }],
  ])("rejects %s", async (_n, over) => {
    expect(await codeOf(set({ employeeId: "e2", input: validInput(over) }))).toBe("BAD_USER_INPUT");
    expect(prisma.employee.findUnique).not.toHaveBeenCalled();
  });

  it("rejects a missing input", async () => {
    expect(await codeOf(set({ employeeId: "e2" }))).toBe("BAD_USER_INPUT");
  });

  it("fails for an unknown employee", async () => {
    prisma.employee.findUnique.mockResolvedValue(null);
    const err = await failure(set({ employeeId: "x", input: validInput() }));
    expect(err.extensions.code).toBe("BAD_USER_INPUT");
    expect(err.message).toMatch(/employee not found/i);
  });

  it.each(["EMPLOYEE", "MANAGER"])("forbids a %s from changing their own bank account", async (role) => {
    expect(await codeOf(set({ employeeId: "e2", input: validInput() }, role, { userId: "u2" }))).toBe("FORBIDDEN");
    expect(prisma.employee.findUnique).not.toHaveBeenCalled();
    expect(prisma.bankAccount.upsert).not.toHaveBeenCalled();
  });

  it.each(["EMPLOYEE", "MANAGER"])("forbids a %s from changing another employee's bank account", async (role) => {
    expect(await codeOf(set({ employeeId: "e2", input: validInput() }, role, { userId: "other" }))).toBe("FORBIDDEN");
    expect(prisma.employee.findUnique).not.toHaveBeenCalled();
    expect(prisma.bankAccount.upsert).not.toHaveBeenCalled();
  });

  it.each(["HR", "ADMIN", "SUPER_ADMIN"])("allows %s to change a bank account", async (role) => {
    await set({ employeeId: "e2", input: validInput() }, role);
    expect(prisma.bankAccount.upsert).toHaveBeenCalledTimes(1);
  });

  it("normalises the IFSC and stores only cipher text plus the last four digits", async () => {
    await set({ employeeId: "e2", input: validInput({ accountNumber: " 123456789012 " }) });

    const call = prisma.bankAccount.upsert.mock.calls[0][0];
    expect(call.where).toEqual({ employeeId: "e2" });
    expect(call.create).toMatchObject({
      employeeId: "e2",
      accountHolder: "Bob Ray",
      bankName: "Demo Bank",
      ifsc: "ABCD0123456",
      accountLast4: "9012",
    });
    expect(call.create.accountNumberCipher).not.toContain("123456789012");
    expect(decrypt(call.create.accountNumberCipher)).toBe("123456789012");
    expect(call.update).not.toHaveProperty("employeeId");
    expect(call.update.accountNumberCipher).toBe(call.create.accountNumberCipher);
  });

  it("uses a fresh cipher each time the same number is saved", async () => {
    await set({ employeeId: "e2", input: validInput() });
    await set({ employeeId: "e2", input: validInput() });
    const [a, b] = prisma.bankAccount.upsert.mock.calls.map((c: any) => c[0].create.accountNumberCipher);
    expect(a).not.toBe(b);
  });

  it("audits only the bank name and last four digits", async () => {
    await set({ employeeId: "e2", input: validInput() }, "HR", { userId: "hr-user" });

    const audit = prisma.auditLog.create.mock.calls[0][0].data;
    expect(audit).toMatchObject({
      actorId: "hr-user",
      action: "employee.bank_account.set",
      entity: "Employee",
      entityId: "e2",
      changes: { bankName: "Demo Bank", accountLast4: "9012" },
    });
    const serialized = JSON.stringify(audit);
    expect(serialized).not.toContain("123456789012");
    expect(serialized).not.toContain("ABCD0123456");
    expect(serialized).not.toContain("accountNumberCipher");
  });

  it("fails loudly when the encryption key is not configured", async () => {
    config.bankEncryptionKey = "";
    await expect(set({ employeeId: "e2", input: validInput() })).rejects.toThrow(/BANK_ENCRYPTION_KEY/);
    expect(prisma.bankAccount.upsert).not.toHaveBeenCalled();
  });
});
