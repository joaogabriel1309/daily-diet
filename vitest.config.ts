import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["test/**/*.test.ts"],
    // Cada arquivo de teste usa seu próprio banco em memória.
    env: { NODE_ENV: "test", DATABASE_URL: ":memory:" },
  },
});
