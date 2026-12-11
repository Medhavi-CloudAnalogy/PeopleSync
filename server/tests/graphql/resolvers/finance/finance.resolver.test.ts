import { randomBytes } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const config = vi.hoisted(() => ({ bankEncryptionKey: "" }));
vi.mock("../../../../src/config", () => ({ default: config }));

import {
  financeResolvers,
  toIdentityDTO,
  toPayslipDTO,
  toRevisionDTOs,
} from "../../../../src/graphql/resolvers/finance/finance.resolver";
import { decrypt, encrypt } from "../../../../src/utils/crypto";
import { codeOf, createPrismaMock, ctxFor, failure, run } from "../../../helpers/attorg-mocks";

const { prisma, reset } = createPrismaMock();
const Q = financeResolvers.Query;
const M = financeResolvers.Mutation;

const d = (s: string) => new Date(`${s}T00:00:00.000Z`);

beforeEach(() => {
  config.bankEncryptionKey = randomBytes(32).toString("base64");
  reset();
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-11T06:00:00.000Z"));
  prisma.company.findFirst.mockResolvedValue({ name: "Acme Ltd", timezone: "Asia/Kolkata" });
});
afterEach(() => vi.useRealTimers());

const identityRow = (over: Record<string, unknown> = {}) => ({
  id: "d1",
  slot: "PAN",
  type: "PAN",
  numberCipher: encrypt("ABCDE1234F"),
  numberLast4: "234F",
  nameOnDocument: "ALEX DOE",
  dateOfBirth: d("2000-01-01"),
  parentName: "RAY DOE",
  address: null,
  gender: null,
  enrollmentNumber: null,
  fileCount: 1,
  verified: true,
  verifiedAt: new Date("2026-02-10T00:00:00.000Z"),
  ...over,
});

const payslipRow = (over: Record<string, unknown> = {}) => ({
  id: "p1",
  year: 2026,
  month: 11,
  totalWorkingDays: 30,
  lossOfPayDays: 0,
  payableDays: 30,
  employeeDetails: { employeeCode: "EMP-1", department: "Delivery", panMasked: "XXXXXX234F" },
  publishedAt: new Date("2026-12-01T00:00:00.000Z"),
  lines: [
    { kind: "CONTRIBUTION", name: "PF Employee", amount: 1750, sortOrder: 0 },
    { kind: "EARNING", name: "HRA", amount: 7292.5, sortOrder: 1 },
    { kind: "EARNING", name: "Basic", amount: 14583.25, sortOrder: 0 },
  ],
  ...over,
});

describe("DTO mappers", () => {
  it("masks the identity number and decrypts the full one", () => {
    const dto = toIdentityDTO(identityRow());
    expect(dto).toMatchObject({ maskedNumber: "XXXXXX234F", fullNumber: "ABCDE1234F", dateOfBirth: "2000-01-01", verified: true });
    expect(dto).not.toHaveProperty("numberCipher");
  });

  it("masks an Aadhaar in the grouped format", () => {
    const dto = toIdentityDTO(identityRow({ type: "AADHAAR", slot: "PHOTO_ID", numberLast4: "9669" }));
    expect(dto.maskedNumber).toBe("XXXX-XXXX-9669");
  });

  it("totals a payslip and orders its lines", () => {
    const dto = toPayslipDTO(payslipRow());
    expect(dto.earnings.map((l) => l.name)).toEqual(["Basic", "HRA"]);
    expect(dto.totalEarnings).toBe(21875.75);
    expect(dto.totalContributions).toBe(1750);
    expect(dto.netPay).toBe(20125.75);
    expect(dto).toMatchObject({ periodStart: "2026-11-01", periodEnd: "2026-11-30" });
  });

  it("fills missing snapshot details with null", () => {
    const dto = toPayslipDTO(payslipRow({ employeeDetails: null }));
    expect(dto.details.employeeCode).toBeNull();
    expect(dto.details.panMasked).toBeNull();
  });

  it("flags only the newest revision already in effect as current", () => {
    const rows = [
      { id: "old", effectiveFrom: d("2026-02-09"), annualAmount: 207456, components: [] },
      { id: "now", effectiveFrom: d("2026-08-09"), annualAmount: 350000, components: [] },
      { id: "future", effectiveFrom: d("2027-02-01"), annualAmount: 400000, components: [] },
    ];
    const dtos = toRevisionDTOs(rows, d("2026-12-11"));
    expect(dtos.map((r) => r.id)).toEqual(["future", "now", "old"]);
    expect(dtos.filter((r) => r.isCurrent).map((r) => r.id)).toEqual(["now"]);
  });

  it("treats a revision effective today as current", () => {
    const [r] = toRevisionDTOs([{ id: "a", effectiveFrom: d("2026-12-11"), annualAmount: 1, components: [] }], d("2026-12-11"));
    expect(r.isCurrent).toBe(true);
  });

  it("has no current revision when all are in the future", () => {
    const [r] = toRevisionDTOs([{ id: "a", effectiveFrom: d("2027-01-01"), annualAmount: 1, components: [] }], d("2026-12-11"));
    expect(r.isCurrent).toBe(false);
  });
});

describe("self-service queries", () => {
  const names = ["myFinanceSummary", "mySalary", "myPayslips", "myPayslipYears"] as const;

  it.each(names)("%s requires authentication", async (name) => {
    expect(await codeOf(run(Q[name], {}, ctxFor(prisma, null)))).toBe("UNAUTHENTICATED");
  });

  it.each(names)("%s fails for an account without an employee profile", async (name) => {
    const err = await failure(run(Q[name], {}, ctxFor(prisma, "EMPLOYEE", { viewerEmployeeId: null })));
    expect(err.extensions.code).toBe("FORBIDDEN");
    expect(err.message).toMatch(/employee profile/i);
  });

  describe("myFinanceSummary", () => {
    const summary = () => run(Q.myFinanceSummary, {}, ctxFor(prisma, "EMPLOYEE"));

    beforeEach(() => prisma.identityDocument.findMany.mockResolvedValue([]));

    it("returns safe defaults for an employee with no payroll data", async () => {
      prisma.payslip.findFirst.mockResolvedValue(null);
      prisma.payrollProfile.findUnique.mockResolvedValue(null);
      prisma.bankAccount.findUnique.mockResolvedValue(null);
      prisma.identityDocument.findMany.mockResolvedValue([]);

      expect(await summary()).toEqual({
        lastPayrollCycle: null,
        payment: { mode: "BANK_TRANSFER", bankName: null, accountNumber: null, ifsc: null, accountHolder: null, branch: null },
        statutory: {
          pf: { enabled: false, number: null, uan: null, joinedAt: null, accountName: null },
          esi: { eligible: false, number: null },
          lwf: { enabled: false },
        },
        identityDocuments: [],
      });
    });

    it("only reads the viewer's own records", async () => {
      await summary();
      expect(prisma.payslip.findFirst.mock.calls[0][0].where).toEqual({ employeeId: "e1" });
      expect(prisma.payrollProfile.findUnique).toHaveBeenCalledWith({ where: { employeeId: "e1" } });
      expect(prisma.bankAccount.findUnique).toHaveBeenCalledWith({ where: { employeeId: "e1" } });
      expect(prisma.identityDocument.findMany).toHaveBeenCalledWith({ where: { employeeId: "e1" } });
    });

    it("assembles payment, statutory, cycle and identity data", async () => {
      prisma.payslip.findFirst.mockResolvedValue({ year: 2026, month: 11, totalWorkingDays: 30, lossOfPayDays: 1.5 });
      prisma.payrollProfile.findUnique.mockResolvedValue({
        paymentMode: "BANK_TRANSFER", bankBranch: "Noida", pfEnabled: true, pfNumber: "PF1", uan: "123456789012",
        pfJoinedAt: d("2026-02-09"), pfAccountName: "Alex Doe", esiEligible: true, esiNumber: "ESI1", lwfEnabled: false,
      });
      prisma.bankAccount.findUnique.mockResolvedValue({
        bankName: "Demo Bank", ifsc: "ABCD0123456", accountHolder: "Alex Doe", accountNumberCipher: encrypt("123456789012"),
      });
      prisma.identityDocument.findMany.mockResolvedValue([
        identityRow({ id: "a2", slot: "ADDRESS_PROOF", type: "AADHAAR", numberLast4: "9669" }),
        identityRow({ id: "pan", slot: "PAN" }),
        identityRow({ id: "a1", slot: "PHOTO_ID", type: "AADHAAR", numberLast4: "9669" }),
      ]);

      const result = await summary();
      expect(result.lastPayrollCycle).toEqual({
        year: 2026, month: 11, periodStart: "2026-11-01", periodEnd: "2026-11-30", workingDays: 30, lossOfPayDays: 1.5,
      });
      expect(result.payment).toEqual({
        mode: "BANK_TRANSFER", bankName: "Demo Bank", accountNumber: "123456789012", ifsc: "ABCD0123456",
        accountHolder: "Alex Doe", branch: "Noida",
      });
      expect(result.statutory.pf).toEqual({ enabled: true, number: "PF1", uan: "123456789012", joinedAt: "2026-02-09", accountName: "Alex Doe" });
      expect(result.statutory.esi).toEqual({ eligible: true, number: "ESI1" });
      expect(result.identityDocuments.map((x: { id: string }) => x.id)).toEqual(["pan", "a1", "a2"]);
    });

    it("looks up the latest payslip newest first", async () => {
      await summary();
      expect(prisma.payslip.findFirst.mock.calls[0][0].orderBy).toEqual([{ year: "desc" }, { month: "desc" }]);
    });
  });

  describe("mySalary", () => {
    const salary = () => run(Q.mySalary, {}, ctxFor(prisma, "EMPLOYEE"));
    const revision = (id: string, date: string, amount: number) => ({
      id, effectiveFrom: d(date), annualAmount: amount,
      components: [{ name: "Basic", annualAmount: amount, sortOrder: 0 }],
    });

    it("defaults to monthly pay and the new tax regime", async () => {
      prisma.payrollProfile.findUnique.mockResolvedValue(null);
      prisma.salaryRevision.findMany.mockResolvedValue([]);
      expect(await salary()).toEqual({ payCycle: "MONTHLY", taxRegime: "NEW", currentAnnualCompensation: null, revisions: [] });
    });

    it("returns revisions newest first with the current compensation", async () => {
      prisma.payrollProfile.findUnique.mockResolvedValue({ payCycle: "WEEKLY", taxRegime: "OLD" });
      prisma.salaryRevision.findMany.mockResolvedValue([
        revision("r1", "2026-02-09", 207456),
        revision("r2", "2026-08-09", 350000),
      ]);

      const result = await salary();
      expect(result).toMatchObject({ payCycle: "WEEKLY", taxRegime: "OLD", currentAnnualCompensation: 350000 });
      expect(result.revisions.map((r: { id: string; isCurrent: boolean }) => [r.id, r.isCurrent])).toEqual([["r2", true], ["r1", false]]);
    });

    it("ignores a scheduled future revision when stating current compensation", async () => {
      prisma.payrollProfile.findUnique.mockResolvedValue(null);
      prisma.salaryRevision.findMany.mockResolvedValue([
        revision("r1", "2026-08-09", 350000),
        revision("r2", "2027-01-01", 500000),
      ]);
      expect((await salary()).currentAnnualCompensation).toBe(350000);
    });

    it("only queries the viewer's revisions", async () => {
      prisma.payrollProfile.findUnique.mockResolvedValue(null);
      prisma.salaryRevision.findMany.mockResolvedValue([]);
      await salary();
      expect(prisma.salaryRevision.findMany.mock.calls[0][0].where).toEqual({ employeeId: "e1" });
    });
  });

  describe("myPayslips", () => {
    it("maps rows to payslips for the viewer", async () => {
      prisma.payslip.findMany.mockResolvedValue([payslipRow()]);
      const result = await run(Q.myPayslips, {}, ctxFor(prisma, "EMPLOYEE"));
      expect(result).toHaveLength(1);
      expect(result[0].netPay).toBe(20125.75);
      const arg = prisma.payslip.findMany.mock.calls[0][0];
      expect(arg.where).toEqual({ employeeId: "e1" });
      expect(arg.orderBy).toEqual([{ year: "desc" }, { month: "desc" }]);
    });

    it("filters by year when given", async () => {
      prisma.payslip.findMany.mockResolvedValue([]);
      await run(Q.myPayslips, { year: 2025 }, ctxFor(prisma, "EMPLOYEE"));
      expect(prisma.payslip.findMany.mock.calls[0][0].where).toEqual({ employeeId: "e1", year: 2025 });
    });

    it.each([1999, 2101, 2026.5])("rejects year %s", async (year) => {
      expect(await codeOf(run(Q.myPayslips, { year }, ctxFor(prisma, "EMPLOYEE")))).toBe("BAD_USER_INPUT");
      expect(prisma.payslip.findMany).not.toHaveBeenCalled();
    });
  });

  it("myPayslipYears returns distinct years newest first", async () => {
    prisma.payslip.findMany.mockResolvedValue([{ year: 2026 }, { year: 2025 }]);
    expect(await run(Q.myPayslipYears, {}, ctxFor(prisma, "EMPLOYEE"))).toEqual([2026, 2025]);
    expect(prisma.payslip.findMany.mock.calls[0][0]).toMatchObject({ distinct: ["year"], orderBy: { year: "desc" } });
  });
});

describe("HR-only mutations: access", () => {
  const validProfile = { employeeId: "e2", input: { payCycle: "MONTHLY" } };
  const validIdentity = { employeeId: "e2", input: { slot: "PAN", type: "PAN", number: "ABCDE1234F", nameOnDocument: "Alex" } };
  const validRevision = { employeeId: "e2", input: { effectiveFrom: "2026-08-09", components: [{ name: "Basic", annualAmount: 1000 }] } };
  const validPayslip = { employeeId: "e2", input: { year: 2026, month: 11, totalWorkingDays: 30, earnings: [{ name: "Basic", amount: 100 }] } };

  const cases = [
    ["setPayrollProfile", M.setPayrollProfile, validProfile],
    ["setIdentityDocument", M.setIdentityDocument, validIdentity],
    ["addSalaryRevision", M.addSalaryRevision, validRevision],
    ["removeSalaryRevision", M.removeSalaryRevision, { id: "r1" }],
    ["publishPayslip", M.publishPayslip, validPayslip],
    ["deletePayslip", M.deletePayslip, { id: "p1" }],
  ] as const;

  it.each(cases)("%s requires authentication", async (_n, fn, args) => {
    expect(await codeOf(run(fn, args, ctxFor(prisma, null)))).toBe("UNAUTHENTICATED");
  });

  it.each(cases.flatMap(([n, fn, args]) => (["EMPLOYEE", "MANAGER"] as const).map((role) => [n, role, fn, args] as const)))(
    "%s is forbidden for %s, even on their own record",
    async (_n, role, fn, args) => {
      expect(await codeOf(run(fn, args, ctxFor(prisma, role, { userId: "u2" })))).toBe("FORBIDDEN");
      expect(prisma.$transaction).not.toHaveBeenCalled();
    },
  );
});

describe("setPayrollProfile", () => {
  const set = (input: Record<string, unknown>, role = "HR") =>
    run(M.setPayrollProfile, { employeeId: "e2", input }, ctxFor(prisma, role));
  const stored = {
    id: "pp1", employeeId: "e2", paymentMode: "BANK_TRANSFER", bankBranch: null, payCycle: "MONTHLY", taxRegime: "NEW",
    pfEnabled: false, pfNumber: null, uan: null, pfJoinedAt: null, pfAccountName: null, esiEligible: false, esiNumber: null, lwfEnabled: false,
  };

  beforeEach(() => {
    prisma.employee.findUnique.mockResolvedValue({ id: "e2" });
    prisma.payrollProfile.upsert.mockImplementation(async ({ create }) => ({ ...stored, ...create }));
  });

  it.each(["HR", "ADMIN", "SUPER_ADMIN"])("lets %s write", async (role) => {
    await set({ payCycle: "WEEKLY" }, role);
    expect(prisma.payrollProfile.upsert).toHaveBeenCalledTimes(1);
  });

  it("writes only the fields that were sent", async () => {
    await set({ pfEnabled: true, pfNumber: "PF1", taxRegime: null });
    const call = prisma.payrollProfile.upsert.mock.calls[0][0];
    expect(call.update).toEqual({ pfEnabled: true, pfNumber: "PF1" });
    expect(call.create).toEqual({ employeeId: "e2", pfEnabled: true, pfNumber: "PF1" });
  });

  it("clears an optional field when sent as null", async () => {
    await set({ pfNumber: null, pfJoinedAt: null });
    expect(prisma.payrollProfile.upsert.mock.calls[0][0].update).toEqual({ pfNumber: null, pfJoinedAt: null });
  });

  it("turns a blank text field into null", async () => {
    await set({ bankBranch: "   " });
    expect(prisma.payrollProfile.upsert.mock.calls[0][0].update).toEqual({ bankBranch: null });
  });

  it("converts the PF join date and returns it as a date string", async () => {
    const result = await set({ pfJoinedAt: "2026-02-09" });
    expect(prisma.payrollProfile.upsert.mock.calls[0][0].update.pfJoinedAt).toEqual(d("2026-02-09"));
    expect(result.pfJoinedAt).toBe("2026-02-09");
  });

  it.each([
    ["a short UAN", { uan: "12345" }],
    ["a UAN with letters", { uan: "12345678901A" }],
    ["an impossible date", { pfJoinedAt: "2026-02-30" }],
    ["a badly formatted date", { pfJoinedAt: "09/02/2026" }],
    ["an unknown payment mode", { paymentMode: "BARTER" }],
    ["an unknown tax regime", { taxRegime: "FLAT" }],
  ])("rejects %s", async (_n, input) => {
    expect(await codeOf(set(input))).toBe("BAD_USER_INPUT");
    expect(prisma.payrollProfile.upsert).not.toHaveBeenCalled();
  });

  it("fails for an unknown employee", async () => {
    prisma.employee.findUnique.mockResolvedValue(null);
    expect(await codeOf(set({ payCycle: "WEEKLY" }))).toBe("BAD_USER_INPUT");
  });

  it("audits which fields changed but not their values", async () => {
    await set({ pfNumber: "SECRET-PF", pfEnabled: true });
    const audit = prisma.auditLog.create.mock.calls[0][0].data;
    expect(audit).toMatchObject({ action: "employee.payroll_profile.set", entity: "Employee", entityId: "e2" });
    expect([...audit.changes.fields].sort()).toEqual(["pfEnabled", "pfNumber"]);
    expect(JSON.stringify(audit)).not.toContain("SECRET-PF");
  });
});

describe("setIdentityDocument", () => {
  const valid = (over: Record<string, unknown> = {}) => ({
    slot: "PAN", type: "PAN", number: "abcde 1234f", nameOnDocument: "Alex Doe", ...over,
  });
  const set = (input: Record<string, unknown>, role = "HR", opts = {}) =>
    run(M.setIdentityDocument, { employeeId: "e2", input }, ctxFor(prisma, role, opts));

  beforeEach(() => {
    prisma.employee.findUnique.mockResolvedValue({ id: "e2" });
    prisma.identityDocument.upsert.mockImplementation(async ({ create }) => ({ id: "d1", ...create }));
  });

  it("normalises, encrypts and stores only the last four in the clear", async () => {
    await set(valid());
    const call = prisma.identityDocument.upsert.mock.calls[0][0];
    expect(call.where).toEqual({ employeeId_slot: { employeeId: "e2", slot: "PAN" } });
    expect(call.create).toMatchObject({ employeeId: "e2", slot: "PAN", type: "PAN", numberLast4: "234F", nameOnDocument: "Alex Doe" });
    expect(call.create.numberCipher).not.toContain("ABCDE1234F");
    expect(decrypt(call.create.numberCipher)).toBe("ABCDE1234F");
    expect(call.update).not.toHaveProperty("slot");
    expect(call.update).not.toHaveProperty("employeeId");
  });

  it("returns the masked and full number", async () => {
    const result = await set(valid());
    expect(result).toMatchObject({ maskedNumber: "XXXXXX234F", fullNumber: "ABCDE1234F", slot: "PAN" });
  });

  it("accepts an Aadhaar typed with dashes as photo ID", async () => {
    const result = await set(valid({ slot: "PHOTO_ID", type: "AADHAAR", number: "2345-6789-0123", enrollmentNumber: "E-1" }));
    expect(result).toMatchObject({ maskedNumber: "XXXX-XXXX-0123", fullNumber: "234567890123", enrollmentNumber: "E-1" });
  });

  it("uses a fresh cipher on every save", async () => {
    await set(valid());
    await set(valid());
    const [a, b] = prisma.identityDocument.upsert.mock.calls.map((c: any) => c[0].create.numberCipher);
    expect(a).not.toBe(b);
  });

  it("is unverified unless HR marks it verified in the same request", async () => {
    await set(valid());
    expect(prisma.identityDocument.upsert.mock.calls[0][0].create).toMatchObject({ verified: false, verifiedAt: null, verifiedById: null });
  });

  it("records who verified and when", async () => {
    await set(valid({ verified: true }), "HR", { userId: "hr-1" });
    const data = prisma.identityDocument.upsert.mock.calls[0][0].create;
    expect(data).toMatchObject({ verified: true, verifiedById: "hr-1" });
    expect(data.verifiedAt).toEqual(new Date("2026-12-11T06:00:00.000Z"));
  });

  it.each([
    ["a PAN in the photo ID slot", { slot: "PHOTO_ID" }],
    ["an Aadhaar in the PAN slot", { type: "AADHAAR", number: "234567890123" }],
    ["a malformed PAN", { number: "ABCDE12345" }],
    ["a short Aadhaar", { slot: "PHOTO_ID", type: "AADHAAR", number: "2345" }],
    ["an Aadhaar starting with 1", { slot: "PHOTO_ID", type: "AADHAAR", number: "123456789012" }],
    ["a blank name", { nameOnDocument: "  " }],
    ["a negative file count", { fileCount: -1 }],
    ["an impossible birth date", { dateOfBirth: "2000-02-31" }],
  ])("rejects %s", async (_n, over) => {
    expect(await codeOf(set(valid(over)))).toBe("BAD_USER_INPUT");
    expect(prisma.identityDocument.upsert).not.toHaveBeenCalled();
  });

  it("fails for an unknown employee", async () => {
    prisma.employee.findUnique.mockResolvedValue(null);
    expect(await codeOf(set(valid()))).toBe("BAD_USER_INPUT");
  });

  it("never writes the number or cipher to the audit log", async () => {
    await set(valid({ verified: true }));
    const audit = prisma.auditLog.create.mock.calls[0][0].data;
    expect(audit).toMatchObject({
      action: "employee.identity_document.set",
      entityId: "e2",
      changes: { slot: "PAN", type: "PAN", last4: "234F", verified: true },
    });
    const text = JSON.stringify(audit);
    expect(text).not.toContain("ABCDE1234F");
    expect(text).not.toContain("Cipher");
  });

  it("fails loudly when the encryption key is missing", async () => {
    config.bankEncryptionKey = "";
    await expect(set(valid())).rejects.toThrow(/BANK_ENCRYPTION_KEY/);
    expect(prisma.identityDocument.upsert).not.toHaveBeenCalled();
  });
});

describe("addSalaryRevision", () => {
  const input = (over: Record<string, unknown> = {}) => ({
    effectiveFrom: "2026-08-09",
    components: [{ name: "Basic", annualAmount: 175000.5 }, { name: "HRA", annualAmount: 87500.25 }],
    ...over,
  });
  const add = (i: Record<string, unknown>, role = "HR", opts = {}) =>
    run(M.addSalaryRevision, { employeeId: "e2", input: i }, ctxFor(prisma, role, opts));

  beforeEach(() => {
    prisma.employee.findUnique.mockResolvedValue({ id: "e2" });
    prisma.salaryRevision.findUnique.mockResolvedValue(null);
    prisma.salaryRevision.create.mockResolvedValue({ id: "r1" });
    prisma.salaryRevision.findMany.mockResolvedValue([
      { id: "r1", effectiveFrom: d("2026-08-09"), annualAmount: 262500.75, components: [{ name: "Basic", annualAmount: 175000.5, sortOrder: 0 }] },
    ]);
  });

  it("stores the revision with ordered components and a rounded total", async () => {
    await add(input(), "HR", { userId: "hr-1" });
    const data = prisma.salaryRevision.create.mock.calls[0][0].data;
    expect(data).toMatchObject({ employeeId: "e2", effectiveFrom: d("2026-08-09"), annualAmount: 262500.75, createdById: "hr-1" });
    expect(data.components.create).toEqual([
      { name: "Basic", annualAmount: 175000.5, sortOrder: 0 },
      { name: "HRA", annualAmount: 87500.25, sortOrder: 1 },
    ]);
  });

  it("returns the revision with its current flag", async () => {
    const result = await add(input());
    expect(result).toMatchObject({ id: "r1", effectiveFrom: "2026-08-09", isCurrent: true, annualAmount: 262500.75 });
  });

  it("rejects a second revision on the same date", async () => {
    prisma.salaryRevision.findUnique.mockResolvedValue({ id: "existing" });
    const err = await failure(add(input()));
    expect(err.extensions.code).toBe("BAD_USER_INPUT");
    expect(err.message).toMatch(/already exists/i);
    expect(prisma.salaryRevision.create).not.toHaveBeenCalled();
  });

  it.each([
    ["no components", { components: [] }],
    ["a zero amount", { components: [{ name: "Basic", annualAmount: 0 }] }],
    ["a negative amount", { components: [{ name: "Basic", annualAmount: -5 }] }],
    ["a blank component name", { components: [{ name: " ", annualAmount: 10 }] }],
    ["duplicate component names", { components: [{ name: "Basic", annualAmount: 1 }, { name: "basic", annualAmount: 2 }] }],
    ["too many components", { components: Array.from({ length: 31 }, (_, i) => ({ name: `C${i}`, annualAmount: 1 })) }],
    ["a bad date", { effectiveFrom: "2026-13-01" }],
  ])("rejects %s", async (_n, over) => {
    expect(await codeOf(add(input(over)))).toBe("BAD_USER_INPUT");
    expect(prisma.salaryRevision.create).not.toHaveBeenCalled();
  });

  it("fails for an unknown employee", async () => {
    prisma.employee.findUnique.mockResolvedValue(null);
    expect(await codeOf(add(input()))).toBe("BAD_USER_INPUT");
  });

  it("audits the date and total", async () => {
    await add(input());
    expect(prisma.auditLog.create.mock.calls[0][0].data).toMatchObject({
      action: "employee.salary_revision.add",
      entityId: "e2",
      changes: { effectiveFrom: "2026-08-09", annualAmount: 262500.75 },
    });
  });
});

describe("removeSalaryRevision", () => {
  it("deletes and audits", async () => {
    prisma.salaryRevision.findUnique.mockResolvedValue({ id: "r1", employeeId: "e2", effectiveFrom: d("2026-08-09") });
    expect(await run(M.removeSalaryRevision, { id: "r1" }, ctxFor(prisma, "HR"))).toBe(true);
    expect(prisma.salaryRevision.delete).toHaveBeenCalledWith({ where: { id: "r1" } });
    expect(prisma.auditLog.create.mock.calls[0][0].data).toMatchObject({
      action: "employee.salary_revision.remove", entityId: "e2", changes: { effectiveFrom: "2026-08-09" },
    });
  });

  it("reports NOT_FOUND for an unknown revision", async () => {
    prisma.salaryRevision.findUnique.mockResolvedValue(null);
    expect(await codeOf(run(M.removeSalaryRevision, { id: "x" }, ctxFor(prisma, "HR")))).toBe("NOT_FOUND");
    expect(prisma.salaryRevision.delete).not.toHaveBeenCalled();
  });
});

describe("publishPayslip", () => {
  const input = (over: Record<string, unknown> = {}) => ({
    year: 2026,
    month: 11,
    totalWorkingDays: 30,
    lossOfPayDays: 2,
    earnings: [{ name: "Basic", amount: 14583.33 }, { name: "HRA", amount: 7291.67 }],
    contributions: [{ name: "PF Employee", amount: 1750 }],
    ...over,
  });
  const publish = (i: Record<string, unknown>, role = "HR", opts = {}) =>
    run(M.publishPayslip, { employeeId: "e2", input: i }, ctxFor(prisma, role, opts));

  const employee = {
    id: "e2", employeeCode: "EMP-2", firstName: "Alex", lastName: "Doe", joinedAt: d("2026-02-09"),
    department: { name: "Delivery" }, designation: { title: "Developer - I" },
    payrollProfile: { paymentMode: "BANK_TRANSFER", uan: "123456789012", pfNumber: "PF1", esiNumber: "ESI1" },
    bankAccount: { bankName: "Demo Bank", ifsc: "ABCD0123456", accountLast4: "9012" },
    identityDocuments: [{ numberLast4: "234F" }],
  };

  beforeEach(() => {
    prisma.employee.findUnique.mockResolvedValue(employee);
    prisma.payslip.upsert.mockImplementation(async ({ create }) => ({
      id: "p1",
      publishedAt: new Date("2026-12-11T06:00:00.000Z"),
      ...create,
      lines: create.lines.create,
    }));
  });

  it("snapshots the employee's details with bank and PAN masked", async () => {
    await publish(input());
    const details = prisma.payslip.upsert.mock.calls[0][0].create.employeeDetails;
    expect(details).toEqual({
      companyName: "Acme Ltd", employeeCode: "EMP-2", employeeName: "Alex Doe", dateJoined: "2026-02-09",
      department: "Delivery", designation: "Developer - I", paymentMode: "BANK_TRANSFER", bankName: "Demo Bank",
      ifsc: "ABCD0123456", bankAccountMasked: "XXXXXXX9012", uan: "123456789012", pfNumber: "PF1", esiNumber: "ESI1",
      panMasked: "XXXXXX234F",
    });
  });

  it("tolerates an employee with no payroll profile, bank account or PAN", async () => {
    prisma.employee.findUnique.mockResolvedValue({ ...employee, payrollProfile: null, bankAccount: null, identityDocuments: [] });
    await publish(input());
    expect(prisma.payslip.upsert.mock.calls[0][0].create.employeeDetails).toMatchObject({
      paymentMode: "BANK_TRANSFER", bankName: null, bankAccountMasked: null, uan: null, panMasked: null,
    });
  });

  it("derives payable days and returns computed totals", async () => {
    const result = await publish(input());
    expect(prisma.payslip.upsert.mock.calls[0][0].create).toMatchObject({ payableDays: 28, totalWorkingDays: 30, lossOfPayDays: 2 });
    expect(result).toMatchObject({ totalEarnings: 21875, totalContributions: 1750, netPay: 20125, year: 2026, month: 11 });
  });

  it("stores earnings and contributions as ordered lines", async () => {
    await publish(input());
    expect(prisma.payslip.upsert.mock.calls[0][0].create.lines.create).toEqual([
      { kind: "EARNING", name: "Basic", amount: 14583.33, sortOrder: 0 },
      { kind: "EARNING", name: "HRA", amount: 7291.67, sortOrder: 1 },
      { kind: "CONTRIBUTION", name: "PF Employee", amount: 1750, sortOrder: 0 },
    ]);
  });

  it("replaces the lines when a month is republished", async () => {
    await publish(input());
    const call = prisma.payslip.upsert.mock.calls[0][0];
    expect(call.where).toEqual({ employeeId_year_month: { employeeId: "e2", year: 2026, month: 11 } });
    expect(call.update.lines.deleteMany).toEqual({});
    expect(call.update.lines.create).toEqual(call.create.lines.create);
  });

  it("defaults loss of pay to zero and contributions to none", async () => {
    await publish(input({ lossOfPayDays: undefined, contributions: undefined }));
    expect(prisma.payslip.upsert.mock.calls[0][0].create).toMatchObject({ lossOfPayDays: 0, payableDays: 30 });
  });

  it("allows publishing the current month", async () => {
    await publish(input({ month: 12 }));
    expect(prisma.payslip.upsert).toHaveBeenCalledTimes(1);
  });

  it("rejects a month that has not started", async () => {
    const err = await failure(publish(input({ year: 2027, month: 1 })));
    expect(err.extensions.code).toBe("BAD_USER_INPUT");
    expect(err.message).toMatch(/not started/i);
    expect(prisma.payslip.upsert).not.toHaveBeenCalled();
  });

  it("uses the company time zone to decide what the current month is", async () => {
    // 20:00 UTC on 31 Dec is already 1 Jan in India
    vi.setSystemTime(new Date("2026-12-31T20:00:00.000Z"));
    await publish(input({ year: 2027, month: 1 }));
    expect(prisma.payslip.upsert).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["month 0", { month: 0 }],
    ["month 13", { month: 13 }],
    ["a year before 2000", { year: 1999 }],
    ["no earnings", { earnings: [] }],
    ["a negative earning", { earnings: [{ name: "Basic", amount: -1 }] }],
    ["a blank line name", { earnings: [{ name: "", amount: 1 }] }],
    ["loss of pay above working days", { lossOfPayDays: 31 }],
    ["more than 31 working days", { totalWorkingDays: 32 }],
    ["contributions above earnings", { contributions: [{ name: "PF", amount: 99999 }] }],
  ])("rejects %s", async (_n, over) => {
    expect(await codeOf(publish(input(over)))).toBe("BAD_USER_INPUT");
    expect(prisma.payslip.upsert).not.toHaveBeenCalled();
  });

  it("fails for an unknown employee", async () => {
    prisma.employee.findUnique.mockResolvedValue(null);
    expect(await codeOf(publish(input()))).toBe("BAD_USER_INPUT");
  });

  it("records the publisher and audits the net pay", async () => {
    await publish(input(), "HR", { userId: "hr-1" });
    expect(prisma.payslip.upsert.mock.calls[0][0].create.publishedById).toBe("hr-1");
    expect(prisma.auditLog.create.mock.calls[0][0].data).toMatchObject({
      actorId: "hr-1",
      action: "employee.payslip.publish",
      entityId: "e2",
      changes: { year: 2026, month: 11, netPay: 20125 },
    });
  });
});

describe("deletePayslip", () => {
  it("deletes and audits", async () => {
    prisma.payslip.findUnique.mockResolvedValue({ id: "p1", employeeId: "e2", year: 2026, month: 11 });
    expect(await run(M.deletePayslip, { id: "p1" }, ctxFor(prisma, "ADMIN"))).toBe(true);
    expect(prisma.payslip.delete).toHaveBeenCalledWith({ where: { id: "p1" } });
    expect(prisma.auditLog.create.mock.calls[0][0].data).toMatchObject({
      action: "employee.payslip.delete", entityId: "e2", changes: { year: 2026, month: 11 },
    });
  });

  it("reports NOT_FOUND for an unknown payslip", async () => {
    prisma.payslip.findUnique.mockResolvedValue(null);
    expect(await codeOf(run(M.deletePayslip, { id: "x" }, ctxFor(prisma, "HR")))).toBe("NOT_FOUND");
    expect(prisma.payslip.delete).not.toHaveBeenCalled();
  });
});

describe("employeeFinance (HR view)", () => {
  const view = (role: string | null = "HR", employeeId = "e2") =>
    run(Q.employeeFinance, { employeeId }, ctxFor(prisma, role));

  beforeEach(() => {
    prisma.employee.findUnique.mockResolvedValue({ id: "e2" });
    prisma.payrollProfile.findUnique.mockResolvedValue(null);
    prisma.identityDocument.findMany.mockResolvedValue([]);
    prisma.salaryRevision.findMany.mockResolvedValue([]);
    prisma.payslip.findMany.mockResolvedValue([]);
  });

  it("requires authentication", async () => {
    expect(await codeOf(view(null))).toBe("UNAUTHENTICATED");
  });

  it.each(["EMPLOYEE", "MANAGER"])("is forbidden for %s, even for their own record", async (role) => {
    expect(await codeOf(run(Q.employeeFinance, { employeeId: "e1" }, ctxFor(prisma, role, { viewerEmployeeId: "e1" })))).toBe("FORBIDDEN");
    expect(prisma.payslip.findMany).not.toHaveBeenCalled();
  });

  it.each(["HR", "ADMIN", "SUPER_ADMIN"])("lets %s read", async (role) => {
    expect(await view(role)).toBeTruthy();
  });

  it("reports NOT_FOUND for an unknown employee", async () => {
    prisma.employee.findUnique.mockResolvedValue(null);
    expect(await codeOf(view())).toBe("NOT_FOUND");
    expect(prisma.payrollProfile.findUnique).not.toHaveBeenCalled();
  });

  it("rejects a missing employee id", async () => {
    expect(await codeOf(run(Q.employeeFinance, {}, ctxFor(prisma, "HR")))).toBe("BAD_USER_INPUT");
  });

  it("returns empty collections and a null profile for a new employee", async () => {
    expect(await view()).toEqual({ payrollProfile: null, identityDocuments: [], revisions: [], payslips: [] });
  });

  it("returns everything on file for that employee only", async () => {
    prisma.payrollProfile.findUnique.mockResolvedValue({
      id: "pp1", employeeId: "e2", paymentMode: "CASH", bankBranch: null, payCycle: "MONTHLY", taxRegime: "OLD",
      pfEnabled: true, pfNumber: "PF1", uan: null, pfJoinedAt: d("2026-02-09"), pfAccountName: null,
      esiEligible: false, esiNumber: null, lwfEnabled: false,
    });
    prisma.identityDocument.findMany.mockResolvedValue([
      identityRow({ id: "a", slot: "PHOTO_ID", type: "AADHAAR", numberLast4: "9669" }),
      identityRow({ id: "pan", slot: "PAN" }),
    ]);
    prisma.salaryRevision.findMany.mockResolvedValue([
      { id: "r1", effectiveFrom: d("2026-08-09"), annualAmount: 350000, components: [{ name: "Basic", annualAmount: 350000, sortOrder: 0 }] },
    ]);
    prisma.payslip.findMany.mockResolvedValue([payslipRow()]);

    const result = await view();
    expect(result.payrollProfile).toMatchObject({ paymentMode: "CASH", taxRegime: "OLD", pfJoinedAt: "2026-02-09" });
    expect(result.identityDocuments.map((x: { id: string }) => x.id)).toEqual(["pan", "a"]);
    expect(result.identityDocuments[0].fullNumber).toBe("ABCDE1234F");
    expect(result.revisions[0]).toMatchObject({ id: "r1", isCurrent: true });
    expect(result.payslips[0].netPay).toBe(20125.75);

    expect(prisma.payrollProfile.findUnique).toHaveBeenCalledWith({ where: { employeeId: "e2" } });
    expect(prisma.identityDocument.findMany).toHaveBeenCalledWith({ where: { employeeId: "e2" } });
    expect(prisma.salaryRevision.findMany.mock.calls[0][0].where).toEqual({ employeeId: "e2" });
    const slips = prisma.payslip.findMany.mock.calls[0][0];
    expect(slips.where).toEqual({ employeeId: "e2" });
    expect(slips.orderBy).toEqual([{ year: "desc" }, { month: "desc" }]);
    expect(slips.take).toBe(60);
  });
});
