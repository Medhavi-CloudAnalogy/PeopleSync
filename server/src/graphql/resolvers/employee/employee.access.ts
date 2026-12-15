import type { GraphQLContext } from "../../context";
import { HR_ROLES } from "../../../utils/guards";

export async function canViewPersonal(
  ctx: GraphQLContext,
  employee: { userId: string; managerId: string | null },
) {
  const user = ctx.user;
  if (!user) return false;
  if (HR_ROLES.includes(user.role)) return true;
  if (employee.userId === user.id) return true;
  const viewerId = await ctx.getViewerEmployeeId();
  return !!viewerId && employee.managerId === viewerId;
}
