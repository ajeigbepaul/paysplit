import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import jsxA11y from "eslint-plugin-jsx-a11y";
import prettier from "eslint-config-prettier/flat";

/**
 * ESLint 9 flat config. `next lint` was removed in Next 16 (ADR-0002).
 * Architecture boundaries mirror docs/ARCHITECTURE.md §5.
 */
const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // Stricter accessibility rules than next's defaults (WCAG 2.2 AA, ADR-0007).
    rules: {
      ...jsxA11y.flatConfigs.strict.rules,
    },
  },
  {
    rules: {
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
      "@typescript-eslint/consistent-type-imports": "error",
      "no-console": ["warn", { allow: ["warn", "error"] }],
      "react/no-danger": "error",
    },
  },
  {
    // Design-system primitives must not depend on features.
    files: ["src/components/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            { group: ["@/features/*"], message: "components/ must not import features/." },
          ],
        },
      ],
    },
  },
  {
    // Shared 'use cache' reference data must never touch the user session (ADR-0005).
    files: ["src/lib/api/reference.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            { name: "@/lib/session", message: "No user session inside shared 'use cache' scopes." },
          ],
        },
      ],
    },
  },
  prettier,
  globalIgnores([
    ".claude/**",
    ".next/**",
    "out/**",
    "build/**",
    "coverage/**",
    "playwright-report/**",
    "test-results/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
