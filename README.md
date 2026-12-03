# PaySplit Web

The web app for **PaySplit**, a fintech product that automatically splits a user's salary into savings wallets and transfers to beneficiaries, using rules the user defines. It is built for the Talent Nation Frontend Engineer assessment and runs against the provided PaySplit API.

- **Live URL:** https://paysplit-two.vercel.app
- **Demo video:** [Part 1](https://www.loom.com/share/018880d47c414cfab545e4677d2f0e8c) · [Part 2](https://www.loom.com/share/e432e02190324ce6a4f1456e6fe63e30) (Loom)
- **Tool-choice writeup:** [docs/TOOLS.md](docs/TOOLS.md)

## What it does

A real user can sign up, verify their identity, set up their salary partitions and manage them, all against the live sandbox API.

| Area                 | What's there                                                                                                                                                                                                                                                                                                                                                                              |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Landing and auth** | Landing page; create account (details → 6-digit email code → create password); login with "Remember me"; forgot password (email → code → new password); welcome modal; sign-out confirmation.                                                                                                                                                                                             |
| **KYC**              | Profile basics (country, phone) → identity (BVN + NIN, or an international ID) → camera liveness → approval and the dedicated salary account. Money features stay disabled, with the next step explained, until it passes.                                                                                                                                                                |
| **Setup checklist**  | Income (employer, monthly salary, payday) → first wallet → first beneficiary (account name checked with the bank) → first split rule.                                                                                                                                                                                                                                                     |
| **Dashboard**        | Greeting hero with a swipeable deck of the newest notifications; CSV statement export; salary account balance; split allocation, total in wallets and the next split run; cash-flow chart; salary partition ring; recent activity; wallets; onboarding progress.                                                                                                                          |
| **Transactions**     | Full history with All / Wallet / Beneficiary tabs, search, status and date filters, pagination; a details modal per transaction with a PNG receipt. Filters and the open transaction live in the URL.                                                                                                                                                                                     |
| **Destinations**     | Wallet cards with goal progress and wallet detail (edit, move money back to the salary account, linked rule, history); beneficiary table (search, Active / Paused, edit, delete) and beneficiary detail (account card, linked rule, transfer history).                                                                                                                                    |
| **Split rules**      | Salary baseline, total allocated and remainder; a segmented allocation bar; the rules table (search, Active / Paused, pause / resume, edit, delete); create and edit by fixed amount or percentage, one rule per destination, with server-side over-allocation errors mapped to the form; **Run Now** splits the current salary balance on demand, with a confirm step and a live result. |
| **Settings**         | Profile photo, account ID, salary account details, personal details (names locked after KYC), salary income source, notification preferences per channel, change password.                                                                                                                                                                                                                |
| **Notifications**    | Header bell with an unread dot and a popover of the latest five; a full page with All / Unread and "Mark all as read". Opening one marks it read and goes to its transaction or page.                                                                                                                                                                                                     |

Every screen handles loading, empty, error and success, and works from 375 px phones to 1440 px desktops.

## Tech stack

Next.js 16.4 (App Router, Cache Components, partial prefetching, Turbopack) · React 19.3 · TypeScript (strict) · Tailwind CSS v4 · Radix UI · TanStack Query v5 · Zod 4 · date-fns · Iconsax · Vitest + Testing Library + MSW · Playwright + axe · Vercel.

Why each was chosen: [docs/TOOLS.md](docs/TOOLS.md), with the full reasoning in [`docs/adr/`](docs/adr/).

## Getting started

**Requirements:** Node.js ≥ 20.9 (`.nvmrc` pins 24) and npm.

```bash
npm install
```

```bash
cp .env.example .env.local
```

```bash
npm run dev
```

Open http://localhost:3000. The defaults point at the provided sandbox API, so the app works without further setup.

### Environment variables

All variables are **server-only**. The API token never reaches the browser ([ADR-0003](docs/adr/0003-bff-session-httponly-cookie.md)).

| Variable                | Default          | Purpose                                                                         |
| ----------------------- | ---------------- | ------------------------------------------------------------------------------- |
| `PAYSPLIT_API_BASE_URL` | provided sandbox | Upstream PaySplit API                                                           |
| `SESSION_COOKIE_NAME`   | `ps_session`     | httpOnly cookie that holds the session                                          |
| `SUPPORT_URL`           | _(empty)_        | "Contact support" link on Settings (`mailto:` or `https://`); hidden when empty |

### Scripts

| Script                                      | What it does                                                                              |
| ------------------------------------------- | ----------------------------------------------------------------------------------------- |
| `npm run dev`                               | Dev server (Turbopack)                                                                    |
| `npm run build` / `npm start`               | Production build and serve                                                                |
| `npm run lint` / `lint:fix`                 | ESLint 9 (Next, strict jsx-a11y, architecture boundaries)                                 |
| `npm run typecheck`                         | Generates route types, then runs `tsc --noEmit`                                           |
| `npm test` / `test:watch` / `test:coverage` | Vitest unit, component and server tests (MSW-mocked API)                                  |
| `npm run test:e2e`                          | Playwright + axe against a production build. Run `npx playwright install chromium` first. |
| `npm run format` / `format:check`           | Prettier, with Tailwind class sorting                                                     |
| `npm run check`                             | Lint, typecheck and tests                                                                 |

Commits follow [Conventional Commits](https://www.conventionalcommits.org/), enforced by commitlint. Pre-commit runs ESLint and Prettier on staged files ([ADR-0010](docs/adr/0010-conventional-commits-and-branching.md)).

## Approach

A server-first Next.js app that acts as a **Backend-for-Frontend**:

- **The token stays on the server.** The API's JWT is kept in an httpOnly, SameSite=Lax cookie and attached to upstream calls on the server. Nothing in the browser can read it.
- **Reads** stream from Server Components into Suspense boundaries. Interactive tables and lists use TanStack Query through a **GET-only, allowlisted** same-origin proxy (`/api/bff`).
- **Writes**, sign-in included, are **Server Actions** built with one helper: validate with Zod, authenticate, call upstream, map errors to user copy and form fields. Money requests are never retried automatically (the API has no idempotency keys).
- **Contracts are checked.** Every API response is parsed with Zod. Where the live sandbox differs from its docs, schemas accept both shapes and normalise them ([API-FINDINGS.md](docs/API-FINDINGS.md)).
- **Money is integer kobo** end to end, through one module.
- **Security headers** on every route: a fixed Content-Security-Policy, HSTS, X-Frame-Options, nosniff, Referrer-Policy and Permissions-Policy ([ADR-0011](docs/adr/0011-hosting-and-environments.md)).
- **Feature folders** (`src/features/<domain>`) hold schemas, query keys, Server Actions and components; shared primitives live in `src/components/ui`, which may not import features.

Details: [ARCHITECTURE.md](docs/ARCHITECTURE.md) (diagrams, request lifecycles, caching model, folder layout) and [docs/README.md](docs/README.md) (every ADR and the decision log).

## Design fidelity and deviations

- Figma is the source of truth. Tokens live in [`src/styles/tokens.css`](src/styles/tokens.css); primitives in [`src/components/ui`](src/components/ui); every primitive and state is on the living style guide at **`/design-system`** (not indexed). Each screen was checked in the browser at 1440 px against CSS copied from its Figma frame.
- **Fonts:** Inter is the base; Figma's other families (Arimo, DM Sans, Manrope, Plus Jakarta Sans, Switzer, Public Sans, Poppins) are self-hosted and used exactly where Figma uses them.
- **Contrast:** by the project owner's decision, Figma's colours and sizes are kept even where a few fall below WCAG AA contrast (for example white labels on the Primary 500 button, 2.63:1). Each case is logged in [FIGMA-GAPS.md](docs/FIGMA-GAPS.md) G-14; everything else is keyboard operable, labelled, and has a visible focus state.
- **Gaps:** screens and states Figma doesn't draw (filters, edit and move modals, change password, notifications, phone navigation) are built from Figma's own parts. The PRD decides what a screen must contain when Figma leaves it out ([ADR-0012](docs/adr/0012-prd-first-for-missing-design-and-signup-password.md)). Every gap and deviation is in [FIGMA-GAPS.md](docs/FIGMA-GAPS.md).

## Known gaps

| Item                                       | Why                                                            |
| ------------------------------------------ | -------------------------------------------------------------- |
| Split History                              | PRD must-have with no design yet (FIGMA-GAPS G-03)             |
| Analytics                                  | The Figma section is empty                                     |
| Rule execution modes and inflow conditions | Drawn only as hidden layers; the API has no fields (G-45)      |
| Duplicate-payment protection               | The API has no idempotency keys (API-FINDINGS A13)             |
| Percentage base                            | Rule validation and Run Now use different bases upstream (A17) |
| PDF receipts and statements                | Receipts are PNG and statements CSV; PDF was a stretch goal    |

## Documentation

| Doc                                          | What it is                                                        |
| -------------------------------------------- | ----------------------------------------------------------------- |
| [docs/TOOLS.md](docs/TOOLS.md)               | Tool-choice writeup                                               |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Architecture, request lifecycles, caching, folder layout          |
| [docs/adr/](docs/adr/)                       | Architecture decision records                                     |
| [docs/README.md](docs/README.md)             | Index of ADRs and the decision log                                |
| [docs/API-FINDINGS.md](docs/API-FINDINGS.md) | Where the live API differs from its docs, and how each is handled |
| [docs/FIGMA-GAPS.md](docs/FIGMA-GAPS.md)     | Missing designs, inconsistencies and deliberate deviations        |
| [docs/PLAN.md](docs/PLAN.md)                 | Delivery plan and status                                          |
