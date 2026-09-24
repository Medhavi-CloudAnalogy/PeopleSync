import { ApolloServer } from "@apollo/server";
import config from "../config";
import { typeDefs } from "./schema";
import { resolvers } from "./resolvers";
import type { GraphQLContext } from "./context";

export function createApolloServer() {
  return new ApolloServer<GraphQLContext>({
    typeDefs,
    resolvers,
    includeStacktraceInErrorResponses: config.env === "development",
  });
}