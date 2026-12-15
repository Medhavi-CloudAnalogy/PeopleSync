import { beforeEach, describe, expect, it } from "vitest";
import { emergencyContactResolvers } from "../../../../src/graphql/resolvers/employee/emergency-contact.resolver";
import { codeOf, createPrismaMock, ctxFor, failure, run } from "../../../helpers/attorg-mocks";

const { prisma, reset } = createPrismaMock();
const M = emergencyContactResolvers.Mutation;

const input = (over: Record<string, unknown> = {}) => ({
  name: "Mum",
  relationship: "Mother",
  phone: "555-0101",
  ...over,
});

beforeEach(() => {
  reset();
});

describe("Employee.emergencyContacts", () => {
  const resolve = (role: string | null, opts = {}) =>
    emergencyContactResolvers.Employee.emergencyContacts({ id: "e2", userId: "u2" }, {}, ctxFor(prisma, role, opts));

  it("returns an empty list when not authenticated", async () => {
    expect(await resolve(null)).toEqual([]);
    expect(prisma.emergencyContact.findMany).not.toHaveBeenCalled();
  });

  it.each(["EMPLOYEE", "MANAGER"])("returns an empty list for another user with role %s", async (role) => {
    expect(await resolve(role, { userId: "other" })).toEqual([]);
    expect(prisma.emergencyContact.findMany).not.toHaveBeenCalled();
  });

  it.each(["HR", "ADMIN", "SUPER_ADMIN"])("lists contacts for %s, primary first", async (role) => {
    prisma.emergencyContact.findMany.mockResolvedValue([{ id: "c1" }]);
    expect(await resolve(role)).toEqual([{ id: "c1" }]);
    expect(prisma.emergencyContact.findMany).toHaveBeenCalledWith({
      where: { employeeId: "e2" },
      orderBy: [{ isPrimary: "desc" }, { name: "asc" }],
    });
  });

  it("lists contacts for the employee themselves", async () => {
    prisma.emergencyContact.findMany.mockResolvedValue([]);
    await resolve("EMPLOYEE", { userId: "u2" });
    expect(prisma.emergencyContact.findMany).toHaveBeenCalledTimes(1);
  });
});

describe("addEmergencyContact", () => {
  const add = (args: unknown, role: string | null = "HR", opts = {}) =>
    run(M.addEmergencyContact, args, ctxFor(prisma, role, opts));

  beforeEach(() => {
    prisma.employee.findUnique.mockResolvedValue({ id: "e2", userId: "u2" });
    prisma.emergencyContact.create.mockImplementation(async ({ data }) => ({ id: "c1", ...data }));
  });

  it("requires authentication", async () => {
    expect(await codeOf(add({ employeeId: "e2", input: input() }, null))).toBe("UNAUTHENTICATED");
  });

  it.each([
    ["a blank name", { name: " " }],
    ["a blank relationship", { relationship: "" }],
    ["a relationship over 50 chars", { relationship: "x".repeat(51) }],
    ["a phone under 5 chars", { phone: "1234" }],
    ["a phone over 30 chars", { phone: "1".repeat(31) }],
    ["a non-boolean isPrimary", { isPrimary: "yes" }],
  ])("rejects %s", async (_n, over) => {
    expect(await codeOf(add({ employeeId: "e2", input: input(over) }))).toBe("BAD_USER_INPUT");
    expect(prisma.employee.findUnique).not.toHaveBeenCalled();
  });

  it("fails for an unknown employee", async () => {
    prisma.employee.findUnique.mockResolvedValue(null);
    expect((await failure(add({ employeeId: "x", input: input() }))).message).toMatch(/employee not found/i);
  });

  it.each(["EMPLOYEE", "MANAGER"])("forbids a %s from editing someone else's contacts", async (role) => {
    expect(await codeOf(add({ employeeId: "e2", input: input() }, role, { userId: "other" }))).toBe("FORBIDDEN");
    expect(prisma.emergencyContact.create).not.toHaveBeenCalled();
  });

  it("lets employees manage their own contacts", async () => {
    await add({ employeeId: "e2", input: input() }, "EMPLOYEE", { userId: "u2" });
    expect(prisma.emergencyContact.create).toHaveBeenCalledTimes(1);
  });

  it("creates a non-primary contact without touching existing ones", async () => {
    await add({ employeeId: "e2", input: input({ name: "  Mum  " }) });

    expect(prisma.emergencyContact.updateMany).not.toHaveBeenCalled();
    expect(prisma.emergencyContact.create).toHaveBeenCalledWith({
      data: { name: "Mum", relationship: "Mother", phone: "555-0101", isPrimary: false, employeeId: "e2" },
    });
  });

  it("demotes the current primary contact before adding a new primary", async () => {
    const order: string[] = [];
    prisma.emergencyContact.updateMany.mockImplementation(async () => void order.push("demote"));
    prisma.emergencyContact.create.mockImplementation(async ({ data }) => {
      order.push("create");
      return { id: "c1", ...data };
    });

    const result = await add({ employeeId: "e2", input: input({ isPrimary: true }) });

    expect(order).toEqual(["demote", "create"]);
    expect(prisma.emergencyContact.updateMany).toHaveBeenCalledWith({
      where: { employeeId: "e2" },
      data: { isPrimary: false },
    });
    expect(result.isPrimary).toBe(true);
  });

  it("audits the addition without the contact's details", async () => {
    await add({ employeeId: "e2", input: input() }, "HR", { userId: "hr-user" });
    const audit = prisma.auditLog.create.mock.calls[0][0].data;
    expect(audit).toEqual({
      actorId: "hr-user",
      action: "employee.emergency_contact.add",
      entity: "Employee",
      entityId: "e2",
    });
  });
});

describe("removeEmergencyContact", () => {
  const remove = (args: unknown, role: string | null = "HR", opts = {}) =>
    run(M.removeEmergencyContact, args, ctxFor(prisma, role, opts));

  beforeEach(() => {
    prisma.emergencyContact.findUnique.mockResolvedValue({ id: "c1", employeeId: "e2", employee: { userId: "u2" } });
    prisma.emergencyContact.delete.mockResolvedValue({});
  });

  it("requires authentication", async () => {
    await expect(remove({ id: "c1" }, null)).rejects.toMatchObject({ extensions: { code: "UNAUTHENTICATED" } });
  });

  it("fails for an unknown contact", async () => {
    prisma.emergencyContact.findUnique.mockResolvedValue(null);
    expect((await failure(remove({ id: "x" }))).message).toMatch(/contact not found/i);
  });

  it.each(["EMPLOYEE", "MANAGER"])("forbids a %s from removing someone else's contact", async (role) => {
    expect(await codeOf(remove({ id: "c1" }, role, { userId: "other" }))).toBe("FORBIDDEN");
    expect(prisma.emergencyContact.delete).not.toHaveBeenCalled();
  });

  it("lets the owner remove their own contact", async () => {
    expect(await remove({ id: "c1" }, "EMPLOYEE", { userId: "u2" })).toBe(true);
  });

  it("deletes the contact, audits it and returns true", async () => {
    expect(await remove({ id: "c1" }, "ADMIN", { userId: "admin-1" })).toBe(true);
    expect(prisma.emergencyContact.delete).toHaveBeenCalledWith({ where: { id: "c1" } });
    expect(prisma.auditLog.create.mock.calls[0][0].data).toEqual({
      actorId: "admin-1",
      action: "employee.emergency_contact.remove",
      entity: "Employee",
      entityId: "e2",
    });
  });

  describe("updateEmergencyContact", () => {
    const update = (args: unknown, role: string | null = "HR", opts = {}) =>
      run(M.updateEmergencyContact, args, ctxFor(prisma, role, opts));

    beforeEach(() => {
      prisma.emergencyContact.findUnique.mockResolvedValue({
        id: "c1",
        employeeId: "e2",
        employee: { userId: "u2" },
      });
      prisma.emergencyContact.update.mockImplementation(async ({ data }) => ({ id: "c1", ...data }));
    });

    it("requires authentication", async () => {
      expect(await codeOf(update({ id: "c1", input: input() }, null))).toBe("UNAUTHENTICATED");
    });

    it("fails for an unknown contact", async () => {
      prisma.emergencyContact.findUnique.mockResolvedValue(null);
      expect((await failure(update({ id: "missing", input: input() }))).message).toMatch(/contact not found/i);
    });

    it.each(["EMPLOYEE", "MANAGER"])("forbids a %s from editing another employee's contact", async (role) => {
      expect(await codeOf(update({ id: "c1", input: input() }, role, { userId: "other" }))).toBe("FORBIDDEN");
      expect(prisma.emergencyContact.update).not.toHaveBeenCalled();
    });

    it("allows an employee to update their own contact and audits without contact details", async () => {
      await update(
        { id: "c1", input: input({ name: "Updated name", isPrimary: true }) },
        "EMPLOYEE",
        { userId: "u2" },
      );

      expect(prisma.emergencyContact.updateMany).toHaveBeenCalledWith({
        where: { employeeId: "e2", id: { not: "c1" } },
        data: { isPrimary: false },
      });
      expect(prisma.emergencyContact.update).toHaveBeenCalledWith({
        where: { id: "c1" },
        data: { name: "Updated name", relationship: "Mother", phone: "555-0101", isPrimary: true },
      });
      expect(prisma.auditLog.create.mock.calls[0][0].data).toEqual({
        actorId: "u2",
        action: "employee.emergency_contact.update",
        entity: "Employee",
        entityId: "e2",
      });
    });
  });
});
