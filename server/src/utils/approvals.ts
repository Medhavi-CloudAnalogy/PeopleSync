import type { Role } from "@prisma/client";
import type { GraphQLContext } from "../graphql/context";

const PRIVILEGED: Role[] = ["SUPER_ADMIN", "ADMIN", "HR"];

export async function countPendingApprovals(ctx: GraphQLContext, role: Role) {
  const viewerId = await ctx.getViewerEmployeeId();
  if (!viewerId) return 0;

  const privileged = PRIVILEGED.includes(role);
  if (!privileged && role !== "MANAGER") return 0;

  const where = {
    status: "PENDING" as const,
    employeeId: { not: viewerId },
    ...(!privileged && { employee: { managerId: viewerId } }),
  };
  const [leave, regularization] = await Promise.all([
    ctx.prisma.leaveRequest.count({ where }),
    ctx.prisma.regularizationRequest.count({ where }),
  ]);
  return leave + regularization;
}
