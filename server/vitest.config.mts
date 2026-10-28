import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    env: { TZ: "UTC" },
    coverage: { provider: "v8", include: ["src/**/*.{ts,tsx}"], exclude: ["src/gql/**", "src/graphql/generated/**", "src/components/ui/**"] },
  },
});
