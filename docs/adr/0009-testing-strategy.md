# ADR-0009: Testing strategy

- **Status:** Accepted
- **Date:** 2026-12-02
- **Related:** ADR-0004 (money), ADR-0006 (Zod), ADR-0010 (CI)

## Context

The Scope §6 calls for "meaningful automated tests". Money correctness, form validation and accessibility are graded. The upstream sandbox is shared and stateful, and it needs a real inbox for signup, so it can't be the basis of CI.

## Decision

A risk-based test pyramid.

| Layer         | Tool                                                                                                                                                       | What it covers                                                                                                                                                                                                                                       |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Unit          | **Vitest**                                                                                                                                                 | `lib/money` (parsing and formatting edge cases), allocation projection and over-allocation, date helpers (Africa/Lagos, day-31 handling), error-code mapping, Zod schemas against recorded fixtures, status mappers (KYC, salary account, split run) |
| Component     | **Vitest + Testing Library + user-event + MSW**                                                                                                            | Forms: signup steps, KYC, wallet, beneficiary with resolve, split rule with over-allocation, Run Now confirm. Each feature's empty, loading, error and success states. Gating (`GatedAction`).                                                       |
| Server        | Vitest (node env)                                                                                                                                          | BFF allowlist and 401 handling, cookie flags, CSRF checks on auth handlers, Server Action error mapping                                                                                                                                              |
| E2E           | **Playwright** (Chromium, WebKit; desktop and mobile viewports) against `next build && next start`, with upstream mocked by MSW (`@mswjs/http-middleware`) | The core journey (login → KYC status → create wallet → beneficiary → rule → Run Now → transactions → receipt → logout), plus a keyboard-only pass on it                                                                                              |
| Accessibility | **@axe-core/playwright** on every main route and open modal                                                                                                | Zero serious or critical violations is a CI gate                                                                                                                                                                                                     |
| Manual        | Checklist in `docs/QA-CHECKLIST.md`                                                                                                                        | Live sandbox smoke on the deployed URL, screen-reader spot check (VoiceOver), 375 / 768 / 1440 widths                                                                                                                                                |

- **Fixtures** are sanitised, real sandbox payloads recorded in Phase 2. One fixture set feeds the Zod schemas, MSW and Storybook-free component tests.
- **Coverage target:** ≥90% on `lib/money` and the allocation logic. No global percentage target; meaningful tests matter more than the number.

## Consequences

- **Positive:** fast, deterministic CI. The most likely and most harmful failures (money, gating, forms, a11y) are covered.
- **Negative:** MSW fixtures can drift from the live API. Zod parsing in the live smoke test and the deployed app catches that.
