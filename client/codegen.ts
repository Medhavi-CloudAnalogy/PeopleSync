import type { CodegenConfig } from "@graphql-codegen/cli";

// Types come from the server's merged schema (run `npm run codegen` in /server first).
const config: CodegenConfig = {
  schema: "../server/schema.graphql",
  documents: [
    "src/hooks/timesheets/**/*.ts",
    "src/hooks/directory/**/*.ts",
    "src/hooks/performance/**/*.ts",
  ],
  ignoreNoDocuments: true,
  generates: {
    "src/gql/": {
      preset: "client",
      presetConfig: { fragmentMasking: false },
      config: {
        documentMode: "string",
        enumsAsTypes: true,
        skipTypename: true,
        useTypeImports: true,
      },
    },
  },
};

export default config;
