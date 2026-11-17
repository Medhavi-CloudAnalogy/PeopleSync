import { GraphQLError } from "graphql";
import type { Role } from "@prisma/client";
import type { GraphQLContext } from "../../context";
import { requireAuth } from "../../../utils/guards";
import { reportingHierarchy } from "../../../utils/reporting-hierarchy";

export const HR_ROLES: Role[] = ["SUPER_ADMIN", "ADMIN", "HR"];
export const isHr = (role: Role) => HR_ROLES.includes(role);
export const fail = (message: string, code: "BAD_USER_INPUT" | "FORBIDDEN" | "NOT_FOUND" | "CONFLICT" = "BAD_USER_INPUT") =>
  new GraphQLError(message, { extensions: { code } });

export async function allowedEmployeeIds(ctx: GraphQLContext, includeSelf = true): Promise<string[]> {
  const user = requireAuth(ctx);
  if (isHr(user.role)) return (await ctx.prisma.employee.findMany({ select: { id: true } })).map((e) => e.id);
  const viewerId = await ctx.getViewerEmployeeId();
  if (!viewerId) throw fail("No employee profile is linked to this account", "FORBIDDEN");
  const hierarchy = user.role === "MANAGER"
    ? await reportingHierarchy(ctx.prisma, viewerId)
    : { descendants: [] as string[] };
  return [...(includeSelf ? [viewerId] : []), ...hierarchy.descendants];
}

export async function assertEmployeeAccess(
  ctx: GraphQLContext,
  employeeId: string,
  includeSelf = true,
): Promise<void> {
  const allowed = await allowedEmployeeIds(ctx, includeSelf);
  if (!allowed.includes(employeeId)) throw fail("Forbidden", "FORBIDDEN");
}

export function parseDate(value: string) {
  const date = new Date(`${value}T00:00:00.000Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    throw fail("Dates must use a valid YYYY-MM-DD value");
  }
  return date;
}

export const isoDate = (date: Date) => date.toISOString().slice(0, 10);
export const employeeSelect = {
  id: true, employeeCode: true, firstName: true, lastName: true, departmentId: true, managerId: true,
} as const;
