/**
 * Conventional Commits with project scopes (ADR-0010).
 * @type {import('@commitlint/types').UserConfig}
 */
const config = {
  extends: ["@commitlint/config-conventional"],
  rules: {
    "scope-enum": [
      2,
      "always",
      [
        "ui",
        "api",
        "bff",
        "lib",
        "auth",
        "shell",
        "eligibility",
        "kyc",
        "setup",
        "dashboard",
        "wallets",
        "beneficiaries",
        "split-rules",
        "split-runs",
        "transactions",
        "settings",
        "notifications",
        "a11y",
        "responsive",
        "security",
        "dev",
        "deploy",
        "deps",
        "ci",
        "docs",
      ],
    ],
    "body-max-line-length": [1, "always", 120],
  },
};

export default config;
