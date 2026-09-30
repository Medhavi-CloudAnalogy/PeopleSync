import { GraphQLError } from "graphql";
import type { Role } from "@prisma/client";
import type { GraphQLContext } from "../graphql/context";

export function requireAuth(ctx: GraphQLContext) {
  if (!ctx.user) {
    throw new GraphQLError("Unauthenticated", {
      extensions: { code: "UNAUTHENTICATED", http: { status: 401 } },
    });
  }
  return ctx.user;
}

export function requireRole(ctx: GraphQLContext, ...roles: Role[]) {
  const user = requireAuth(ctx);
  if (!roles.includes(user.role)) {
    throw new GraphQLError("Forbidden", {
      extensions: { code: "FORBIDDEN", http: { status: 403 } },
    });
  }
  return user;
}

// Ownership check: a user may act on their own record, or a privileged role may act on anyone's.
export function requireSelfOrRole(ctx: GraphQLContext, targetUserId: string, ...roles: Role[]) {
  const user = requireAuth(ctx);
  if (user.id === targetUserId || roles.includes(user.role)) return user;
  throw new GraphQLError("Forbidden", {
    extensions: { code: "FORBIDDEN", http: { status: 403 } },
  });
}

export const HR_ROLES: Role[] = ["SUPER_ADMIN", "ADMIN", "HR"];