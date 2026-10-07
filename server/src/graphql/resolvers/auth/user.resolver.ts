import type { GraphQLContext } from "../../context";
import { requireAuth } from "../../../utils/guards";

export const userResolvers = {
  Query: {
    me: (_parent: unknown, _args: unknown, ctx: GraphQLContext) => requireAuth(ctx),
  },
};