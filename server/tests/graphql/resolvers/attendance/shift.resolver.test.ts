import { beforeEach, describe, expect, it } from "vitest";
import { shiftResolvers } from "../../../../src/graphql/resolvers/attendance/shift.resolver";
import { codeOf, createPrismaMock, ctxFor, failure, run } from "../../../helpers/attorg-mocks";

const { prisma, reset } = createPrismaMock();
const Q = shiftResolvers.Query;
const M = shiftResolvers.Mutation;

const shiftRow = (over: Record<string, unknown> = {}) => ({
  id: "sh1",
  name: "General",
  isDefault: false,
  isActive: true,
  ...over,
});
const input = (over: Record<string, unknown> = {}) => ({
  name: "General",
  startTime: "09:30",
  endTime: "18:30",
  ...over,
});

beforeEach(() => {
  reset();
});

describe("shifts query", () => {
  it("requires authentication", async () => {
    expect(await codeOf(run(Q.shifts, {}, ctxFor(prisma, null)))).toBe("UNAUTHENTICATED");
  });

  it.each(["EMPLOYEE", "MANAGER"])("is forbidden for %s", async (role) => {
    expect(await codeOf(run(Q.shifts, {}, ctxFor(prisma, role)))).toBe("FORBIDDEN");
  });

  it.each(["HR", "ADMIN", "SUPER_ADMIN"])("lists shifts for %s, default first", async (role) => {
    prisma.shift.findMany.mockResolvedValue([shiftRow()]);
    expect(await run(Q.shifts, {}, ctxFor(prisma, role))).toEqual([shiftRow()]);
    expect(prisma.shift.findMany).toHaveBeenCalledWith({ orderBy: [{ isDefault: "desc" }, { name: "asc" }] });
  });
});

describe("createShift", () => {
  const create = (args: unknown, role: string | null = "HR") => run(M.createShift, args, ctxFor(prisma, role));
  beforeEach(() => {
    prisma.shift.create.mockImplementation(async ({ data }) => ({ id: "new", ...data }));
  });

  it("requires authentication and an HR role", async () => {
    expect(await codeOf(create({ input: input() }, null))).toBe("UNAUTHENTICATED");
    expect(await codeOf(create({ input: input() }, "MANAGER"))).toBe("FORBIDDEN");
    expect(prisma.shift.create).not.toHaveBeenCalled();
  });

  it("applies defaults for grace, full-day and half-day minutes", async () => {
    await create({ input: input() });
    expect(prisma.shift.create).toHaveBeenCalledWith({
      data: {
        name: "General",
        startTime: "09:30",
        endTime: "18:30",
        graceMinutes: 15,
        fullDayMinutes: 480,
        halfDayMinutes: 240,
        breakMinutes: undefined,
      },
    });
  });

  it("keeps explicitly provided values and trims the name", async () => {
    await create({ input: input({ name: "  Night  ", graceMinutes: 0, fullDayMinutes: 600, halfDayMinutes: 300, breakMinutes: 45 }) });
    expect(prisma.shift.create.mock.calls[0][0].data).toMatchObject({
      name: "Night",
      graceMinutes: 0,
      fullDayMinutes: 600,
      halfDayMinutes: 300,
      breakMinutes: 45,
    });
  });

  it.each([
    ["a one-letter name", { name: "A" }],
    ["a 61-letter name", { name: "x".repeat(61) }],
    ["a start time without leading zero", { startTime: "9:30" }],
    ["hour 24", { startTime: "24:00" }],
    ["minute 60", { endTime: "18:60" }],
    ["negative grace", { graceMinutes: -1 }],
    ["grace over 120", { graceMinutes: 121 }],
    ["fractional minutes", { fullDayMinutes: 480.5 }],
    ["full day under 60", { fullDayMinutes: 59, halfDayMinutes: 30 }],
    ["half day under 30", { halfDayMinutes: 29 }],
    ["break over 480", { breakMinutes: 481 }],
    ["half day equal to full day", { fullDayMinutes: 300, halfDayMinutes: 300 }],
    ["half day above the default full day", { halfDayMinutes: 500 }],
  ])("rejects %s", async (_n, over) => {
    expect(await codeOf(create({ input: input(over) }))).toBe("BAD_USER_INPUT");
    expect(prisma.shift.create).not.toHaveBeenCalled();
  });

  it("audits the creation", async () => {
    await run(M.createShift, { input: input() }, ctxFor(prisma, "ADMIN", { userId: "admin-1" }));
    expect(prisma.auditLog.create.mock.calls[0][0].data).toMatchObject({
      actorId: "admin-1",
      action: "shift.create",
      entity: "Shift",
      entityId: "new",
    });
  });

  it("maps a duplicate name to a friendly BAD_USER_INPUT", async () => {
    prisma.shift.create.mockRejectedValue({ code: "P2002" });
    const err = await failure(create({ input: input() }));
    expect(err.extensions.code).toBe("BAD_USER_INPUT");
    expect(err.message).toMatch(/already exists/i);
  });

  it("rethrows unrelated database errors", async () => {
    const boom = new Error("down");
    prisma.shift.create.mockRejectedValue(boom);
    await expect(create({ input: input() })).rejects.toBe(boom);
  });
});

describe("updateShift", () => {
  const update = (args: unknown, role: string | null = "HR") => run(M.updateShift, args, ctxFor(prisma, role));
  beforeEach(() => {
    prisma.shift.findUnique.mockResolvedValue(shiftRow());
    prisma.shift.update.mockImplementation(async ({ data }) => shiftRow(data));
  });

  it("requires an HR role", async () => {
    expect(await codeOf(update({ id: "sh1", input: input() }, "EMPLOYEE"))).toBe("FORBIDDEN");
  });

  it("validates the input", async () => {
    expect(await codeOf(update({ id: "sh1", input: input({ startTime: "nope" }) }))).toBe("BAD_USER_INPUT");
    expect(await codeOf(update({ id: "", input: input() }))).toBe("BAD_USER_INPUT");
  });

  it("fails for an unknown shift", async () => {
    prisma.shift.findUnique.mockResolvedValue(null);
    const err = await failure(update({ id: "x", input: input() }));
    expect(err.extensions.code).toBe("BAD_USER_INPUT");
    expect(err.message).toMatch(/not found/i);
    expect(prisma.shift.update).not.toHaveBeenCalled();
  });

  it("updates the shift and audits the change", async () => {
    const result = await update({ id: "sh1", input: input({ name: "Renamed" }) });
    expect(prisma.shift.update.mock.calls[0][0]).toMatchObject({ where: { id: "sh1" }, data: { name: "Renamed" } });
    expect(result.name).toBe("Renamed");
    expect(prisma.auditLog.create.mock.calls[0][0].data).toMatchObject({ action: "shift.update", entityId: "sh1" });
  });

  it("maps a duplicate name to a friendly error", async () => {
    prisma.shift.update.mockRejectedValue({ code: "P2002" });
    expect((await failure(update({ id: "sh1", input: input() }))).message).toMatch(/already exists/i);
  });
});

describe("setDefaultShift", () => {
  const setDefault = (args: unknown, role: string | null = "HR") => run(M.setDefaultShift, args, ctxFor(prisma, role));
  beforeEach(() => {
    prisma.shift.findUnique.mockResolvedValue(shiftRow());
    prisma.shift.update.mockImplementation(async ({ data }) => shiftRow(data));
  });

  it("requires an HR role", async () => {
    expect(await codeOf(setDefault({ id: "sh1" }, "MANAGER"))).toBe("FORBIDDEN");
  });

  it("fails for an unknown shift", async () => {
    prisma.shift.findUnique.mockResolvedValue(null);
    expect(await codeOf(setDefault({ id: "x" }))).toBe("BAD_USER_INPUT");
  });

  it("refuses an inactive shift", async () => {
    prisma.shift.findUnique.mockResolvedValue(shiftRow({ isActive: false }));
    expect((await failure(setDefault({ id: "sh1" }))).message).toMatch(/inactive/i);
    expect(prisma.shift.updateMany).not.toHaveBeenCalled();
  });

  it("clears the previous default before setting the new one", async () => {
    const order: string[] = [];
    prisma.shift.updateMany.mockImplementation(async () => void order.push("clear"));
    prisma.shift.update.mockImplementation(async () => {
      order.push("set");
      return shiftRow({ isDefault: true });
    });

    await setDefault({ id: "sh1" });

    expect(order).toEqual(["clear", "set"]);
    expect(prisma.shift.updateMany).toHaveBeenCalledWith({ where: { isDefault: true }, data: { isDefault: false } });
    expect(prisma.shift.update).toHaveBeenCalledWith({ where: { id: "sh1" }, data: { isDefault: true } });
    expect(prisma.auditLog.create.mock.calls[0][0].data).toMatchObject({ action: "shift.set_default", changes: { name: "General" } });
  });
});

describe("setShiftActive", () => {
  const setActive = (args: unknown, role: string | null = "HR") => run(M.setShiftActive, args, ctxFor(prisma, role));
  beforeEach(() => {
    prisma.shift.findUnique.mockResolvedValue(shiftRow());
    prisma.employee.count.mockResolvedValue(0);
    prisma.shift.update.mockImplementation(async ({ data }) => shiftRow(data));
  });

  it("requires an HR role", async () => {
    expect(await codeOf(setActive({ id: "sh1", isActive: false }, "EMPLOYEE"))).toBe("FORBIDDEN");
  });

  it("requires a boolean isActive", async () => {
    expect(await codeOf(setActive({ id: "sh1", isActive: "no" }))).toBe("BAD_USER_INPUT");
  });

  it("fails for an unknown shift", async () => {
    prisma.shift.findUnique.mockResolvedValue(null);
    expect(await codeOf(setActive({ id: "x", isActive: true }))).toBe("BAD_USER_INPUT");
  });

  it("will not deactivate the default shift", async () => {
    prisma.shift.findUnique.mockResolvedValue(shiftRow({ isDefault: true }));
    expect((await failure(setActive({ id: "sh1", isActive: false }))).message).toMatch(/another shift the default/i);
    expect(prisma.shift.update).not.toHaveBeenCalled();
  });

  it("will not deactivate a shift that employees are assigned to", async () => {
    prisma.employee.count.mockResolvedValue(3);
    expect((await failure(setActive({ id: "sh1", isActive: false }))).message).toMatch(/3 employee\(s\)/);
    expect(prisma.shift.update).not.toHaveBeenCalled();
  });

  it("deactivates an unused, non-default shift and audits it", async () => {
    const result = await setActive({ id: "sh1", isActive: false });
    expect(prisma.shift.update).toHaveBeenCalledWith({ where: { id: "sh1" }, data: { isActive: false } });
    expect(result.isActive).toBe(false);
    expect(prisma.auditLog.create.mock.calls[0][0].data).toMatchObject({ action: "shift.set_active", changes: { isActive: false } });
  });

  it("reactivates without checking usage", async () => {
    prisma.shift.findUnique.mockResolvedValue(shiftRow({ isActive: false, isDefault: true }));
    await setActive({ id: "sh1", isActive: true });
    expect(prisma.employee.count).not.toHaveBeenCalled();
    expect(prisma.shift.update).toHaveBeenCalledWith({ where: { id: "sh1" }, data: { isActive: true } });
  });
});

describe("assignShift", () => {
  const assign = (args: unknown, role: string | null = "HR") => run(M.assignShift, args, ctxFor(prisma, role));
  beforeEach(() => {
    prisma.employee.findUnique.mockResolvedValue({ id: "e1" });
    prisma.shift.findUnique.mockResolvedValue(shiftRow());
    prisma.employee.update.mockResolvedValue({});
  });

  it("requires an HR role", async () => {
    expect(await codeOf(assign({ employeeId: "e1", shiftId: "sh1" }, "MANAGER"))).toBe("FORBIDDEN");
  });

  it("requires an employee id", async () => {
    expect(await codeOf(assign({ shiftId: "sh1" }))).toBe("BAD_USER_INPUT");
  });

  it("fails for an unknown employee", async () => {
    prisma.employee.findUnique.mockResolvedValue(null);
    expect((await failure(assign({ employeeId: "x", shiftId: "sh1" }))).message).toMatch(/employee not found/i);
  });

  it("fails for an unknown or inactive shift", async () => {
    prisma.shift.findUnique.mockResolvedValue(null);
    expect(await codeOf(assign({ employeeId: "e1", shiftId: "x" }))).toBe("BAD_USER_INPUT");
    prisma.shift.findUnique.mockResolvedValue(shiftRow({ isActive: false }));
    expect(await codeOf(assign({ employeeId: "e1", shiftId: "sh1" }))).toBe("BAD_USER_INPUT");
    expect(prisma.employee.update).not.toHaveBeenCalled();
  });

  it("assigns the shift, audits and returns true", async () => {
    expect(await assign({ employeeId: "e1", shiftId: "sh1" })).toBe(true);
    expect(prisma.employee.update).toHaveBeenCalledWith({ where: { id: "e1" }, data: { shiftId: "sh1" } });
    expect(prisma.auditLog.create.mock.calls[0][0].data).toMatchObject({
      action: "employee.assign_shift",
      entityId: "e1",
      changes: { shiftId: "sh1" },
    });
  });

  it.each([null, undefined])("resets to the company default when shiftId is %s", async (shiftId) => {
    expect(await assign({ employeeId: "e1", shiftId })).toBe(true);
    expect(prisma.shift.findUnique).not.toHaveBeenCalled();
    expect(prisma.employee.update).toHaveBeenCalledWith({ where: { id: "e1" }, data: { shiftId: null } });
  });
});
