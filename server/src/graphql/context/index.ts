import type { ExpressContextFunctionArgument } from "@as-integrations/express5";
import type { User } from "@prisma/client";
import prisma from "../../config/prisma";
import { getUserFromRequest } from "../../middleware/auth";

export interface GraphQLContext {
  prisma: typeof prisma;
  user: User | null;
  ip: string | null;
  userAgent: string | null;
  getViewerEmployeeId: () => Promise<string | null>;
}
export async function createContext({
  req,
}: ExpressContextFunctionArgument): Promise<GraphQLContext> {
  const user = await getUserFromRequest(req);
  let cached: Promise<string | null> | undefined;

  return {
    prisma,
    user,
    ip: req.ip ?? null,
    userAgent: req.headers["user-agent"]?.slice(0, 255) ?? null,
    // Looked up at most once per request, and only if a field needs it
    getViewerEmployeeId: () => {
      if (!user) return Promise.resolve(null);
      cached ??= prisma.employee
        .findUnique({ where: { userId: user.id }, select: { id: true } })
        .then((e) => e?.id ?? null);
      return cached;
    },
  };
}