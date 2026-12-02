# ADR-0010: Conventional Commits, phase branches and CI gates

- **Status:** Accepted
- **Date:** 2026-12-02
- **Related:** [`PLAN.md`](../PLAN.md)

## Context

Reviewers will read the git history. The plan is organised in phases, and each phase should produce clearly defined commits that show how the app was built up.

## Decision

- **Conventional Commits**, enforced by commitlint (`@commitlint/config-conventional`) through a Husky `commit-msg` hook.
  - Types: `feat`, `fix`, `refactor`, `perf`, `test`, `docs`, `chore`, `ci`, `build`, `style`.
  - The scope is the feature or layer: `ui`, `api`, `bff`, `auth`, `kyc`, `setup`, `dashboard`, `wallets`, `beneficiaries`, `split-rules`, `split-runs`, `transactions`, `settings`, `notifications`, `a11y`, `lib`, `deploy`.
  - The commit body references the ADR or PRD item when relevant (`Refs: ADR-0004, FR-15`).
- **Branching:** `main` is always deployable. One branch per phase (`phase/03-auth`), squash-merged by PR so `main` reads phase by phase. The detailed commits stay visible in the PR. If PR overhead becomes too much under the timebox, we commit straight to `main` with the same message discipline.
- **Pre-commit** (lint-staged): eslint --fix and prettier on staged files.
- **CI** (GitHub Actions) on every push and PR: install, lint, typecheck, unit/component tests, build, and Playwright e2e with axe against the built app using MSW. All must pass before merge.
- **Docs move with the code:** a commit that changes a decision also updates its ADR, `ARCHITECTURE.md` or the findings docs.

## Consequences

- **Positive:** a readable history that matches the plan; regressions are caught early.
- **Negative:** some overhead per commit, which is worth it for a graded repo.
