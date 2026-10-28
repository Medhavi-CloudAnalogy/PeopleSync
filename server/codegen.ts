import type { CodegenConfig } from "@graphql-codegen/cli";
import { typeDefs } from "./src/graphql/schema";

// The merged schema is the contract the client generates its types from;
// the generated types give resolvers typed args and return values.
const config: CodegenConfig = {
  schema: typeDefs.join("\n"),
  generates: {
    "schema.graphql": {
      plugins: ["schema-ast"],
      config: { includeDirectives: false },
    },
    "src/graphql/generated/types.ts": {
      plugins: ["typescript", "typescript-resolvers"],
      config: {
        contextType: "../context#GraphQLContext",
        enumsAsTypes: true,
        useTypeImports: true,
      },
    },
  },
};

export default config;
