# PaySplit Web: Delivery plan

> Talent Nation · Frontend Engineer take-home · Timebox 2 days · **Deadline: 2026-12-04 10:54**
> Architecture: [ARCHITECTURE.md](ARCHITECTURE.md) · Decisions: [ADRs](README.md#architecture-decision-records) · Findings: [API](API-FINDINGS.md), [Figma](FIGMA-GAPS.md)

## Current status (2026-12-03)

- **Complete:** Phases 0–6 and 8–9 (design system, data layer, auth, KYC, setup checklist, dashboard, destinations, transactions, settings, notifications). From Phase 7, the Split Rules page (summary, allocation bar, rules table, create / edit / pause / delete). From Phase 10, the security headers and the 375 px phone pass.
- **Run Now** is built without a design (FIGMA-GAPS G-04), since the Project Scope and PRD both require a manual run.
- **Deferred:** Split History waits for a design (FIGMA-GAPS G-03). Analytics has no design.
- **Deployed:** https://paysplit-two.vercel.app (Vercel). Live check: pages load, signed-out routes redirect to login, security headers are sent, and the BFF rejects unauthenticated calls.
- **Left:** the rest of Phase 10 (keyboard and axe pass on every route, end-to-end journey test, QA checklist).

## Deliverables (Talent Nation checklist)

- [x] **Public** GitHub repo with a README (setup, how to run, approach)
- [x] Live URL on a free host (Vercel), pointed at the provided API: https://paysplit-two.vercel.app
- [x] Demo video in two parts: [Part 1](https://www.loom.com/share/018880d47c414cfab545e4677d2f0e8c), [Part 2](https://www.loom.com/share/e432e02190324ce6a4f1456e6fe63e30)
- [x] Tool-choice writeup ([`docs/TOOLS.md`](TOOLS.md)). **Required.**

## Stack at a glance

Next.js **16.4.6** (App Router, Cache Components, `proxy.ts`, Turbopack) · React 19.3 · TypeScript strict · Tailwind v4 · Radix · Iconsax · TanStack Query 5 · Zod 4 · Vitest + MSW · Playwright + axe · Vercel. (React Hook Form, Recharts and @react-pdf/renderer were planned and not needed; see [TOOLS.md](TOOLS.md).)

## Working rules

- Conventional Commits with feature scopes. One branch per phase, squash-merged ([ADR-0010](adr/0010-conventional-commits-and-branching.md)).
- **Docs in the same commit as the code they describe.** New decision → ADR or decision-log row. A new API quirk → an `API-FINDINGS` row. A Figma deviation → a `FIGMA-GAPS` row.
- Each phase ends green: lint, typecheck, tests, build. It's deployed to a Vercel preview from Phase 2 onwards.
- Every screen ships with loading, empty, error and success states and passes axe before it counts as done.

---

## Phase 0: Repo, scaffold and tooling (~1.5 h)

- `chore: init next.js 16.4 app (app router, typescript strict, turbopack)`
- `chore: enable cacheComponents, partialPrefetching, typedRoutes in next.config`
- `chore: add eslint 9 flat config (next, jsx-a11y, import boundaries) and prettier`
- `chore: add husky, lint-staged and commitlint (conventional)`
- `chore: add vitest, testing-library, msw and playwright with axe`
- `ci: add github actions (lint, typecheck, test, build, e2e)`
- `chore: add zod-validated server env and .env.example`
- `docs: add project README skeleton and link docs/ index`

## Phase 1: Design system (~3 h)

- `feat(ui): add figma tokens (primary/gray ramps, accents, spacing, radii, type scale) to tokens.css`, with values read per layer from the Figma copy.
- `feat(ui): load inter via next/font and set base typography`
- `feat(ui): add button (primary/outline/link/inactive × lg/sm) with aa-compliant contrast`
- `feat(ui): add input, password, phone (dial code), money/percent, otp, select/combobox, textarea`
- `feat(ui): add dialog/sheet, tabs, segmented toggle, radio-card, switch, popover, tooltip, toast`
- `feat(ui): add status pill, skeleton, empty/error state, stepper, progress, allocation bar`
- `feat(ui): add responsive data table with mobile card list and pagination`
- `test(ui): unit and axe tests for primitives`
- `docs: record final status-colour shades and contrast ratios (ADR-0007, FIGMA-GAPS G-14)`

## Phase 2: Data layer, BFF and session (~3 h)

- `feat(lib): add money (kobo) and dates (africa/lagos) utilities with tests` (ADR-0004)
- `feat(api): add ApiError, error-code copy map and server-only fetch client` (A14)
- `feat(auth): add session cookie helpers, React.cache getSession and proxy.ts redirects` (ADR-0003)
- `feat(bff): add GET-only allowlisted /api/bff proxy with csv streaming`
- `feat(api): add 'use cache' reference loaders (categories, countries)` (ADR-0005)
- `feat(api): add query client provider, server prefetch + hydration helpers`
- `test(bff): allowlist, 401 handling, cookie flags`
- **Payload capture** with your test account: `feat(api): add zod schemas and msw fixtures from recorded sandbox payloads`
- `docs: resolve API-FINDINGS open questions (A6, A7, A8, A16, A19)`

## Phase 3: Auth (~3 h)

- `feat(auth): landing page with modal-over-landing layout`
- `feat(auth): login with remember-me and ACCOUNT_SETUP_INCOMPLETE recovery` (A4)
- `feat(auth): 3-step signup (details → email otp with resend countdown → set password)` (A3, G-01)
- `feat(auth): forgot password flow` (G-02)
- `feat(auth): welcome modal, sign-out confirmation, session-ended notice` (G-16)
- `test(auth): form validation and flow tests`

## Phase 4: App shell, eligibility and KYC (~4 h)

- `feat(shell): static top nav with suspended user menu, breadcrumbs, mobile sheet` (G-13)
- `feat(eligibility): useEligibility hook, GatedAction and verification banner` (A11)
- `feat(kyc): resumable stepper page from kyc status`
- `feat(kyc): profile basics (country + dial-code phone validation)` (A7)
- `feat(kyc): nigeria bvn/nin verification and international document upload` (A9, A10)
- `feat(kyc): liveness selfie capture with compression and upload fallback`
- `feat(kyc): status mapping, error/retry states, identity approved modal` (G-18)

## Phase 5: Setup checklist and dashboard (~4 h)

- `feat(setup): salary partitions wizard (income → wallet → beneficiary → rule) and progress popover`
- `feat(dashboard): hero, notification carousel, balance card with hide/show, account details` (G-17)
- `feat(dashboard): stat cards with expected-vs-confirmed labelling` (I-07)
- `feat(dashboard): cash-flow chart (monthly/daily buckets) and partition donut with data tables` (A20)
- `feat(dashboard): recent activity, wallets list, empty and onboarding states`
- ~~`feat(dev): sandbox-only simulate salary credit`~~ (A25): dropped 2026-12-03; not in Figma or the brief

**End of Day 1:** phases 0–5 on a Vercel preview.

## Phase 6: Destinations (~4 h)

- `feat(wallets): wallet cards with target progress and all-wallet activity`
- `feat(wallets): create/edit wallet with save-and-create-rule` (G-08)
- `feat(wallets): wallet detail, history tabs, move to salary account, guarded delete` (G-06, G-07, A24)
- `feat(beneficiaries): list with search/status filter and masked accounts`
- `feat(beneficiaries): add with bank combobox and auto account-name resolve` (A23)
- `feat(beneficiaries): detail, pause/resume, delete with cascade warning, transfer history` (A15)

## Phase 7: Split rules and runs (~4 h)

- `feat(split-rules): summary header and segmented allocation bar`
- `feat(split-rules): rules table (all/active/paused, search), pause/resume/delete`
- `feat(split-rules): create/reconfigure modal with over-allocation preview and server error mapping` (A15, A16, A17)
- `feat(split-runs): run now (review → confirm → result)` (G-04, A13)
- `feat(split-runs): history tab and run detail with skipped reasons and processing polling` (G-03, A22)

## Phase 8: Transactions, receipts and statements (~2.5 h)

- `feat(transactions): history with url-synced filters, search, date range, pagination`
- `feat(transactions): detail modal and route`
- `feat(transactions): csv export via bff stream` (A18)
- `feat(transactions): lazy pdf receipt and statement` (A18, G-09)

## Phase 9: Settings and notifications (~2 h)

- `feat(settings): personal details (name-lock aware), salary income and payday`
- `feat(settings): notification preferences and change password with session swap` (A2)
- `feat(settings): avatar upload with compression` (A27)
- `feat(notifications): bell popover, polling, mark read/all, notifications page` (G-05)

## Phase 10: Hardening (~3 h)

- `fix(a11y): axe and keyboard pass on all routes and modals`
- `fix(responsive): 375 / 768 / 1024 / 1440 pass` (G-13)
- `perf: resolve blocking-route warnings, verify instant navigations on a prod build` (ADR-0005)
- `chore(security): csp and security headers` (ADR-0011; fixed policy, not nonces) ✅
- `test(e2e): core journey on desktop and mobile`
- `docs: add QA-CHECKLIST.md`

## Phase 11: Ship (~2 h)

- `chore(deploy): vercel production config` and a smoke test on the live URL against the sandbox
- `docs: final README (setup, scripts, env, architecture summary, design deviations, backend gaps)`
- `docs: TOOLS.md tool-choice writeup` (required)
- Record the demo video. Submit the public repo URL on Talent Nation.

**If time runs short:**

- Must ship: phases 0–8.
- Phase 9: notifications and preferences first; avatar upload last.
- PDF generation is a stretch goal; CSV plus a printable receipt is the fallback.

---

## Prerequisites (you)

1. ✅ Figma copy in your drafts (`0VkE1MTDYNPGwBUcRXUxj8`). The Figma MCP is still blocked by your **View seat**, so we read tokens in the browser editor instead. A Dev or Full seat would enable the MCP.
2. ✅ Sandbox account created. Needed in Phase 2 to record real payloads. Plan for the KYC sandbox test BVN/NIN.
3. ⬜ Public GitHub repo (e.g. `paysplit-web`).
4. ⬜ Vercel account linked to the repo; env `PAYSPLIT_API_BASE_URL`.

## Verification

- CI green: lint, typecheck, Vitest (unit, component, server), Playwright and axe.
- Production build: no blocking-route warnings; nav-to-nav navigations are instant (Navigation Inspector, `instant()` helper).
- Live smoke test on the Vercel URL:
  - Signup → KYC → setup wizard → dashboard.
  - Run Now → transactions → receipt and CSV → settings → logout.
  - At 375 / 768 / 1440 widths, and keyboard only.
- Security: no JWT in `document.cookie`, storage or JS bundles. `/api/bff/admin/*` returns 404. A cross-origin POST to the login Server Action is rejected (ADR-0014).
