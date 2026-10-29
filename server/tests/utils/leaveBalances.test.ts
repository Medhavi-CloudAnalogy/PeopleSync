import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ensureLeaveBalances, ensureYearIfEmpty } from "../../src/utils/leaveBalances";
import { FIXED_NOW, leaveTypeRow } from "../helpers/leave-fixtures";

const db = {
  leaveType: { findMany: vi.fn() },
  leaveBalance: { findMany: vi.fn(), createMany: vi.fn(), count: vi.fn() },
  employee: { findUnique: vi.fn() },
  auditLog: { create: vi.fn() },
};

const ensure = (employees: { id: string; gender: string | null }[], year = 2026) =>
  ensureLeaveBalances(db as never, employees, year);

const createdRows = () => db.leaveBalance.createMany.mock.calls[0][0].data as Record<string, unknown>[];

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(FIXED_NOW);
  db.leaveType.findMany.mockReset().mockResolvedValue([leaveTypeRow()]);
  db.leaveBalance.findMany.mockReset().mockResolvedValue([]);
  db.leaveBalance.createMany.mockReset().mockImplementation(async ({ data }) => ({ count: data.length }));
  db.leaveBalance.count.mockReset().mockResolvedValue(0);
  db.employee.findUnique.mockReset().mockResolvedValue({ gender: "FEMALE", status: "ACTIVE" });
  db.auditLog.create.mockReset().mockResolvedValue({});
});

afterEach(() => {
  vi.useRealTimers();
});

describe("ensureLeaveBalances", () => {
  it("does nothing for an empty employee list", async () => {
    expect(await ensure([])).toBe(0);
    expect(db.leaveType.findMany).not.toHaveBeenCalled();
    expect(db.leaveBalance.createMany).not.toHaveBeenCalled();
  });

  it("creates one balance per employee and active leave type using the annual quota", async () => {
    db.leaveType.findMany.mockResolvedValue([
      leaveTypeRow({ id: "lt1", annualQuota: 12 }),
      leaveTypeRow({ id: "lt2", annualQuota: 6 }),
    ]);

    const created = await ensure([{ id: "e1", gender: null }, { id: "e2", gender: null }]);

    expect(created).toBe(4);
    expect(db.leaveType.findMany).toHaveBeenCalledWith({ where: { isActive: true } });
    expect(createdRows()).toEqual(
      expect.arrayContaining([
        { employeeId: "e1", leaveTypeId: "lt1", year: 2026, allocated: 12, carriedOver: 0 },
        { employeeId: "e2", leaveTypeId: "lt2", year: 2026, allocated: 6, carriedOver: 0 },
      ]),
    );
    expect(createdRows()).toHaveLength(4);
  });

  it("never overwrites existing rows (skipDuplicates)", async () => {
    await ensure([{ id: "e1", gender: null }]);

    expect(db.leaveBalance.createMany).toHaveBeenCalledWith(expect.objectContaining({ skipDuplicates: true }));
  });

  it("looks up the previous year's balances only for the given employees", async () => {
    await ensure([{ id: "e1", gender: null }], 2026);

    expect(db.leaveBalance.findMany).toHaveBeenCalledWith({ where: { employeeId: { in: ["e1"] }, year: 2025 } });
  });

  it("skips gender-restricted leave types for employees of another gender", async () => {
    db.leaveType.findMany.mockResolvedValue([
      leaveTypeRow({ id: "open" }),
      leaveTypeRow({ id: "mat", applicableGender: "FEMALE" }),
    ]);

    await ensure([{ id: "f", gender: "FEMALE" }, { id: "m", gender: "MALE" }, { id: "n", gender: null }]);

    const keys = createdRows().map((r) => `${r.employeeId}:${r.leaveTypeId}`).sort();
    expect(keys).toEqual(["f:mat", "f:open", "m:open", "n:open"]);
  });

  it("carries unused days forward when the type allows it", async () => {
    db.leaveType.findMany.mockResolvedValue([leaveTypeRow({ carryForward: true, maxCarryForward: null })]);
    db.leaveBalance.findMany.mockResolvedValue([
      { employeeId: "e1", leaveTypeId: "lt1", allocated: 12, carriedOver: 2, used: 5 },
    ]);

    await ensure([{ id: "e1", gender: null }]);

    expect(createdRows()[0].carriedOver).toBe(9);
  });

  it("caps carry-forward at maxCarryForward", async () => {
    db.leaveType.findMany.mockResolvedValue([leaveTypeRow({ carryForward: true, maxCarryForward: 5 })]);
    db.leaveBalance.findMany.mockResolvedValue([
      { employeeId: "e1", leaveTypeId: "lt1", allocated: 12, carriedOver: 0, used: 1 },
    ]);

    await ensure([{ id: "e1", gender: null }]);

    expect(createdRows()[0].carriedOver).toBe(5);
  });

  it("never carries a negative balance forward", async () => {
    db.leaveType.findMany.mockResolvedValue([leaveTypeRow({ carryForward: true })]);
    db.leaveBalance.findMany.mockResolvedValue([
      { employeeId: "e1", leaveTypeId: "lt1", allocated: 5, carriedOver: 0, used: 8 },
    ]);

    await ensure([{ id: "e1", gender: null }]);

    expect(createdRows()[0].carriedOver).toBe(0);
  });

  it("carries nothing forward when the type disallows it or there is no previous balance", async () => {
    db.leaveType.findMany.mockResolvedValue([
      leaveTypeRow({ id: "no-cf", carryForward: false }),
      leaveTypeRow({ id: "cf", carryForward: true }),
    ]);
    db.leaveBalance.findMany.mockResolvedValue([
      { employeeId: "e1", leaveTypeId: "no-cf", allocated: 12, carriedOver: 0, used: 0 },
    ]);

    await ensure([{ id: "e1", gender: null }]);

    expect(createdRows().map((r) => r.carriedOver)).toEqual([0, 0]);
  });

  it("returns the number of rows actually inserted", async () => {
    db.leaveBalance.createMany.mockResolvedValue({ count: 1 });
    db.leaveType.findMany.mockResolvedValue([leaveTypeRow({ id: "a" }), leaveTypeRow({ id: "b" })]);

    expect(await ensure([{ id: "e1", gender: null }])).toBe(1);
  });
});

describe("ensureYearIfEmpty", () => {
  const run = (year = 2026) => ensureYearIfEmpty(db as never, "e1", year, "u1");

  it("never creates balances for a year other than the current one", async () => {
    await run(2025);
    await run(2027);

    expect(db.leaveBalance.count).not.toHaveBeenCalled();
    expect(db.leaveBalance.createMany).not.toHaveBeenCalled();
  });

  it("does nothing when the employee already has balances for the year", async () => {
    db.leaveBalance.count.mockResolvedValue(3);

    await run();

    expect(db.employee.findUnique).not.toHaveBeenCalled();
    expect(db.leaveBalance.createMany).not.toHaveBeenCalled();
  });

  it("does nothing for an unknown employee", async () => {
    db.employee.findUnique.mockResolvedValue(null);

    await run();

    expect(db.leaveBalance.createMany).not.toHaveBeenCalled();
  });

  it("does nothing for an inactive employee", async () => {
    db.employee.findUnique.mockResolvedValue({ gender: "FEMALE", status: "TERMINATED" });

    await run();

    expect(db.leaveBalance.createMany).not.toHaveBeenCalled();
  });

  it("allocates balances and records an audit entry for the actor", async () => {
    await run();

    expect(db.leaveBalance.createMany).toHaveBeenCalledTimes(1);
    expect(db.auditLog.create).toHaveBeenCalledWith({
      data: {
        actorId: "u1",
        action: "leave_balance.auto_allocate",
        entity: "LeaveBalance",
        entityId: "e1",
        changes: { year: 2026, created: 1 },
      },
    });
  });

  it("does not write an audit entry when nothing was created", async () => {
    db.leaveType.findMany.mockResolvedValue([]);
    db.leaveBalance.createMany.mockResolvedValue({ count: 0 });

    await run();

    expect(db.auditLog.create).not.toHaveBeenCalled();
  });
});
