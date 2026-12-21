import { GraphQLError } from "graphql";
import type { Prisma } from "@prisma/client";

type HierarchyDb = Pick<Prisma.TransactionClient, "employee">;

export async function reportingHierarchy(db: HierarchyDb, viewerId: string) {
  const employees = await db.employee.findMany({ select: { id: true, managerId: true } });
  const managers = new Map(employees.map((employee) => [employee.id, employee.managerId]));
  const reports = new Map<string, string[]>();
  for (const employee of employees) {
    if (!employee.managerId) continue;
    const direct = reports.get(employee.managerId) ?? [];
    direct.push(employee.id);
    reports.set(employee.managerId, direct);
  }

  const ancestors = new Set<string>();
  let managerId = managers.get(viewerId) ?? null;
  while (managerId) {
    if (managerId === viewerId || ancestors.has(managerId)) {
      throw new GraphQLError("Reporting hierarchy contains a cycle", { extensions: { code: "INTERNAL_SERVER_ERROR" } });
    }
    ancestors.add(managerId);
    managerId = managers.get(managerId) ?? null;
  }

  const descendants = new Set<string>();
  const pending = [...(reports.get(viewerId) ?? [])];
  while (pending.length) {
    const id = pending.pop()!;
    if (id === viewerId || ancestors.has(id) || descendants.has(id)) {
      throw new GraphQLError("Reporting hierarchy contains a cycle", { extensions: { code: "INTERNAL_SERVER_ERROR" } });
    }
    descendants.add(id);
    pending.push(...(reports.get(id) ?? []));
  }

  return { ancestors: [...ancestors], descendants: [...descendants] };
}

export async function myTeamEmployeeScope(
  db: HierarchyDb,
  viewerId: string,
  managerId: string | null,
) {
  const { descendants } = await reportingHierarchy(db, managerId ?? viewerId);
  return [...new Set([viewerId, ...descendants])];
}
