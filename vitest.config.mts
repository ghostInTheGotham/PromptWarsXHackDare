import { defineConfig } from "vitest/config";
export default defineConfig({
  test: {
    include: ["src/**/*.test.ts"],
    coverage: {
      include: [
        "src/lib/security.ts",
        "src/lib/gemini.server.ts",
        "src/lib/history.ts",
        "src/app/api/compare/route.ts",
      ],
      reporter: ["text", "json-summary"],
      thresholds: { lines: 80, functions: 80, branches: 65, statements: 80 },
    },
  },
});
