import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

/**
 * Unit + component + server tests (ADR-0009).
 * - Component tests run in jsdom by default.
 * - Files named *.server.test.ts run in node (BFF, Server Actions, env).
 */
export default defineConfig({
  plugins: [react()],
  resolve: {
    // Vite resolves the "@/*" alias from tsconfig natively.
    tsconfigPaths: true,
    alias: {
      // `server-only` throws outside a React Server environment; it is a no-op under test.
      "server-only": new URL("./src/test/empty-module.ts", import.meta.url).pathname,
    },
  },
  test: {
    globals: false,
    setupFiles: ["./src/test/setup.ts"],
    // No root `include`: projects `extends: true` would concatenate it, and the
    // node project would then also run every jsdom component test.
    exclude: ["node_modules", ".next", "tests/e2e/**"],
    css: false,
    restoreMocks: true,
    coverage: {
      provider: "v8",
      include: ["src/lib/**", "src/features/**"],
      exclude: ["**/*.test.*", "src/mocks/**", "src/test/**"],
    },
    projects: [
      {
        extends: true,
        test: {
          name: "dom",
          environment: "jsdom",
          include: ["src/**/*.test.{ts,tsx}"],
          exclude: ["src/**/*.server.test.ts"],
        },
      },
      {
        extends: true,
        test: {
          name: "node",
          environment: "node",
          include: ["src/**/*.server.test.ts"],
        },
      },
    ],
  },
});
