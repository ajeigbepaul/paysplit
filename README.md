# PaySplit Web

The web app for **PaySplit**, a fintech product that automatically splits a user's salary into savings wallets and transfers to beneficiaries, using rules the user defines. It is built for the Talent Nation Frontend Engineer assessment and runs against the provided PaySplit API.

> **Status:** in progress. Phases 0–2 and the core Phase 3 authentication flows are implemented. The app shell and product screens remain; see the [delivery plan](docs/PLAN.md).

- **Live URL:** _added in Phase 11_
- **Demo video:** _added in Phase 11_

## Tech stack

Next.js 16.4 (App Router, Cache Components, Turbopack) · React 19.3 · TypeScript (strict) · Tailwind CSS v4 · Radix UI · TanStack Query v5 · React Hook Form + Zod 4 · Vitest + MSW · Playwright + axe · Vercel.

Why each was chosen: [`docs/adr/`](docs/adr/). The full tool-choice writeup will be in `docs/TOOLS.md`.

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

Open http://localhost:3000.

### Environment variables

All variables are **server-only**. The API token never reaches the browser ([ADR-0003](docs/adr/0003-bff-session-httponly-cookie.md)).

| Variable                 | Default          | Purpose                                          |
| ------------------------ | ---------------- | ------------------------------------------------ |
| `PAYSPLIT_API_BASE_URL`  | provided sandbox | Upstream PaySplit API                            |
| `SESSION_COOKIE_NAME`    | `ps_session`     | httpOnly cookie that holds the session           |
| `ENABLE_SIMULATE_CREDIT` | `false`          | Shows the sandbox-only "Simulate salary" control |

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

## Architecture

A server-first Next.js app that acts as a **Backend-for-Frontend**:

- The API's JWT is kept in an httpOnly cookie.
- Pages stream from Server Components.
- Mutations run as Server Actions.
- Interactive tables use TanStack Query through a GET-only same-origin proxy.

Details:

- [ARCHITECTURE.md](docs/ARCHITECTURE.md): diagrams, request lifecycles, caching model, folder layout.
- [API-FINDINGS.md](docs/API-FINDINGS.md): API behaviour that shapes the build.
- [FIGMA-GAPS.md](docs/FIGMA-GAPS.md): missing designs, inconsistencies and deliberate deviations.
- [docs/README.md](docs/README.md): index of all decisions (ADRs and the decision log).

## Design system and deviations

- Tokens live in [`src/styles/tokens.css`](src/styles/tokens.css); primitives in [`src/components/ui`](src/components/ui). Every component and state is on the living style guide at **`/design-system`** (not indexed).
- **Design deviations** from Figma are deliberate and listed in [FIGMA-GAPS.md](docs/FIGMA-GAPS.md). The main one is contrast (G-14): the primary button keeps its Primary 500 fill with a Primary 850 label (5.07:1), and links, muted text and status text use darker shades of the Figma hues ([ADR-0007](docs/adr/0007-ui-stack-and-design-tokens.md), [ADR-0013](docs/adr/0013-design-token-amendments.md)).
