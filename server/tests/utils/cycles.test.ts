import { beforeEach, describe, expect, it, vi } from "vitest";
import { assertNoManagerCycle } from "../../src/utils/cycles";
import { failure } from "../helpers/leave-fixtures";

const prisma = { employee: { findUnique: vi.fn() } };

// maps employee id -> manager id; missing ids resolve to null (no such employee)
const org = (managers: Record<string, string | null>) =>
  prisma.employee.findUnique.mockImplementation(async ({ where }: { where: { id: string } }) =>
    where.id in managers ? { managerId: managers[where.id] } : null,
  );

const run = (employeeId: string, candidate: string) =>
  assertNoManagerCycle(prisma as never, employeeId, candidate);

beforeEach(() => {
  prisma.employee.findUnique.mockReset();
});

describe("assertNoManagerCycle", () => {
  it("rejects making an employee their own manager without querying", async () => {
    const err = await failure(run("a", "a"));

    expect(err.extensions.code).toBe("BAD_USER_INPUT");
    expect(err.message).toMatch(/own manager/);
    expect(prisma.employee.findUnique).not.toHaveBeenCalled();
  });

  it("rejects a direct two-person cycle", async () => {
    org({ b: "a", a: null });

    const err = await failure(run("a", "b"));

    expect(err.extensions.code).toBe("BAD_USER_INPUT");
    expect(err.message).toMatch(/reporting cycle/);
  });

  it("rejects a cycle that only appears several levels up the chain", async () => {
    org({ b: "c", c: "d", d: "a", a: null });

    expect((await failure(run("a", "b"))).extensions.code).toBe("BAD_USER_INPUT");
  });

  it("accepts a candidate whose chain ends at the top of the organisation", async () => {
    org({ b: "c", c: null });

    await expect(run("a", "b")).resolves.toBeUndefined();
    expect(prisma.employee.findUnique).toHaveBeenCalledTimes(2);
  });

  it("accepts a candidate that does not exist (nothing to walk)", async () => {
    org({});

    await expect(run("a", "ghost")).resolves.toBeUndefined();
  });

  it("selects only managerId while walking", async () => {
    org({ b: null });

    await run("a", "b");

    expect(prisma.employee.findUnique).toHaveBeenCalledWith({ where: { id: "b" }, select: { managerId: true } });
  });

  it("stops on pre-existing corrupt loops that do not include the employee", async () => {
    org({ b: "c", c: "b" });

    await expect(run("a", "b")).resolves.toBeUndefined();
    expect(prisma.employee.findUnique).toHaveBeenCalledTimes(2);
  });
});
