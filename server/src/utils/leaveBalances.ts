import type { Prisma } from "@prisma/client";
import { carryOver } from "./leave";
import { writeAudit } from "./audit";

type Db = Prisma.TransactionClient;

// Creates any missing balance rows for these employees and year. Never touches existing rows.
export async function ensureLeaveBalances(
  db: Db,
  employees: { id: string; gender: string | null }[],
  year: number,
) {
  if (!employees.length) return 0;
  const [types, prev] = await Promise.all([
    db.leaveType.findMany({ where: { isActive: true } }),
    db.leaveBalance.findMany({ where: { employeeId: { in: employees.map((e) => e.id) }, year: year - 1 } }),
  ]);
  const prevBy = new Map(prev.map((b) => [`${b.employeeId}:${b.leaveTypeId}`, b]));

  const data = employees.flatMap((e) =>
    types
      .filter((t) => t.applicableGender == null || t.applicableGender === e.gender)
      .map((t) => {
        const p = prevBy.get(`${e.id}:${t.id}`);
        let carriedOver = 0;
        if (t.carryForward && p) {
          const left = Number(p.allocated) + Number(p.carriedOver) - Number(p.used);
          carriedOver = carryOver(left, t.maxCarryForward == null ? null : Number(t.maxCarryForward));
        }
        return { employeeId: e.id, leaveTypeId: t.id, year, allocated: t.annualQuota, carriedOver };
      }),
  );
  return (await db.leaveBalance.createMany({ data, skipDuplicates: true })).count;
}

// For one employee, current year only: if they have no rows at all, create them.
export async function ensureYearIfEmpty(db: Db, employeeId: string, year: number, actorUserId: string) {
  if (year !== new Date().getUTCFullYear()) return; // never create other years on demand
  if ((await db.leaveBalance.count({ where: { employeeId, year } })) > 0) return;
  const emp = await db.employee.findUnique({ where: { id: employeeId }, select: { gender: true, status: true } });
  if (!emp || emp.status !== "ACTIVE") return;
  const created = await ensureLeaveBalances(db, [{ id: employeeId, gender: emp.gender }], year);
  if (created) {
    await writeAudit(db, actorUserId, {
      action: "leave_balance.auto_allocate",
      entity: "LeaveBalance",
      entityId: employeeId,
      changes: { year, created },
    });
  }
}