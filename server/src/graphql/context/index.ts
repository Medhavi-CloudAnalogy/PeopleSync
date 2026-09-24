import type { ExpressContextFunctionArgument } from "@as-integrations/express5";
import type { User } from "@prisma/client";
import prisma from "../../config/prisma";
import { getUserFromRequest } from "../../middleware/auth";

export interface GraphQLContext {
  prisma: typeof prisma;
  user: User | null;
}

export async function createContext({
  req,
}: ExpressContextFunctionArgument): Promise<GraphQLContext> {
  return {
    prisma,
    user: await getUserFromRequest(req),
  };
}