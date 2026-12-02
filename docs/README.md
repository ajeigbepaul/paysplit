# PaySplit Web: Documentation

This folder documents every decision taken on the project. **Documentation moves with the code:** a commit that changes behaviour or a decision updates the relevant doc in the same commit ([ADR-0001](adr/0001-record-architecture-decisions.md), [ADR-0010](adr/0010-conventional-commits-and-branching.md)).

## Start here

| Doc                                | What it is                                                                                                   |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| [ARCHITECTURE.md](ARCHITECTURE.md) | The current architecture: diagrams, request lifecycles, caching model, folder layout, cross-cutting concerns |
| [PLAN.md](PLAN.md)                 | Phased delivery plan, with the commit list for each phase                                                    |
| [API-FINDINGS.md](API-FINDINGS.md) | API facts that affect the build, and how each is handled                                                     |
| [FIGMA-GAPS.md](FIGMA-GAPS.md)     | Missing screens, inconsistencies and design deviations, and how each is resolved                             |
| `TOOLS.md` _(Phase 11)_            | The required tool-choice writeup                                                                             |
| `QA-CHECKLIST.md` _(Phase 10)_     | Manual QA and accessibility checklist                                                                        |

## Architecture Decision Records

| #                                                                    | Decision                                                                                          | Status   |
| -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- | -------- |
| [0001](adr/0001-record-architecture-decisions.md)                    | Record architecture decisions as ADRs                                                             | Accepted |
| [0002](adr/0002-framework-nextjs-16.md)                              | Next.js 16.4 App Router, React 19.3, TypeScript strict                                            | Accepted |
| [0003](adr/0003-bff-session-httponly-cookie.md)                      | BFF with an httpOnly session cookie; Server Actions; GET-only proxy                               | Accepted |
| [0004](adr/0004-money-as-integer-kobo.md)                            | Money as integer kobo, through one money module                                                   | Accepted |
| [0005](adr/0005-data-fetching-and-caching.md)                        | Data fetching, caching and prefetching (Cache Components + TanStack Query)                        | Accepted |
| [0006](adr/0006-runtime-validation-zod.md)                           | Validate API responses with Zod                                                                   | Accepted |
| [0007](adr/0007-ui-stack-and-design-tokens.md)                       | UI stack, design tokens and contrast policy                                                       | Accepted |
| [0008](adr/0008-source-of-truth-precedence.md)                       | Precedence: API > Brief > Figma > PRD                                                             | Accepted |
| [0009](adr/0009-testing-strategy.md)                                 | Testing strategy                                                                                  | Accepted |
| [0010](adr/0010-conventional-commits-and-branching.md)               | Conventional Commits, phase branches, CI gates                                                    | Accepted |
| [0011](adr/0011-hosting-and-environments.md)                         | Vercel hosting, environments, security headers                                                    | Accepted |
| [0012](adr/0012-prd-first-for-missing-design-and-signup-password.md) | PRD fills missing design elements; registration collects the password up front                    | Accepted |
| [0013](adr/0013-design-token-amendments.md)                          | Design-token and UI-stack amendments to ADR-0007 (button states, cool-grey text, tested contrast) | Accepted |

New ADRs copy [0000-template.md](adr/0000-template.md).

## Decision log (smaller decisions)

Decisions too small for an ADR. Newest last.

| Date       | Decision                                                                                                                | Reason                                                                                              | Ref                            |
| ---------- | ----------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- | ------------------------------ |
| 2026-12-02 | Nav label is "Destinations", not "My Wallet"                                                                            | Matches the Design Walkthrough and page titles                                                      | FIGMA-GAPS I-01                |
| 2026-12-02 | Signup email field is email only                                                                                        | The API accepts email only                                                                          | FIGMA-GAPS I-02                |
| 2026-12-02 | Priority input accepts 1–100, suggests 1–10                                                                             | The API range is 1–100                                                                              | API-FINDINGS A16               |
| 2026-12-02 | Icons from `iconsax-react`                                                                                              | The Figma icon set is Iconsax                                                                       | ADR-0007                       |
| 2026-12-02 | Avatars compressed and capped at 4 MB                                                                                   | Vercel's ~4.5 MB request body limit                                                                 | API-FINDINGS A27               |
| 2026-12-02 | React Compiler off for v1                                                                                               | Timebox; optional in Next 16                                                                        | ADR-0002                       |
| 2026-12-02 | Missing design elements follow the PRD (e.g. password at registration)                                                  | Project owner decision                                                                              | ADR-0012, FIGMA-GAPS P-01…P-08 |
| 2026-12-02 | Stray fonts (Arimo, Switzer, DM Sans) normalised to Inter                                                               | One font family, consistent type scale                                                              | FIGMA-GAPS I-10                |
| 2026-12-02 | Package manager is npm; Node 24 LTS                                                                                     | pnpm not installed; Node 24 is current LTS                                                          | ADR-0002                       |
| 2026-12-02 | Primary button keeps the Primary 500 fill with a Primary 850 label (5.07:1); hover/pressed go lighter (Primary 400/300) | Closest to Figma that passes AA in every state; darker fills fail with the navy label               | ADR-0013, FIGMA-GAPS G-14      |
| 2026-12-02 | Cool-grey form ramp is named `ink-*`; Tailwind's default palette is cleared                                             | Avoids a clash with the neutral `gray-*` ramp and with Tailwind's `slate`; only Figma colours exist | ADR-0013                       |
| 2026-12-02 | `text-muted` = ink-600 `#475467`, `text-subtle` (placeholders, helper text) = ink-500 `#667085`                         | Matches the Figma form layers and passes AA; neutral Gray 500 fails                                 | ADR-0013, FIGMA-GAPS G-14      |
| 2026-12-02 | Status text shades derived from the Figma accents (success `#217E38`, warning `#B25300`, error `#D90004`)               | Same hue, ≥4.5:1 on white, the page and their tints                                                 | FIGMA-GAPS G-14                |
| 2026-12-02 | Icons from `iconsax-reactjs` (replaces the `iconsax-react` row above)                                                   | The package installed in Phase 0; same Iconsax set and API                                          | ADR-0013                       |
| 2026-12-02 | Toasts via sonner, wrapped in `components/ui/toaster.tsx` and mounted in the root layout                                | Accessible live region out of the box; already a dependency                                         | ADR-0013                       |
| 2026-12-02 | Token contrast is a unit test (`src/styles/tokens.test.ts`)                                                             | A token edit that breaks AA fails CI                                                                | ADR-0013                       |
| 2026-12-02 | Living style guide at `/design-system` (static, `noindex`), scanned by Playwright + axe                                 | One page shows every primitive and state for reviewers and a11y checks                              | ADR-0009                       |
| 2026-12-02 | Table rows act through a stretched button in the first cell; tables become card lists below `md`                        | Whole row clickable _and_ keyboard reachable without `onClick` on `<tr>`                            | FIGMA-GAPS G-13                |

## Research (raw inputs)

| Doc                                                            | Source                                                                                  |
| -------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| [research/api-analysis.md](research/api-analysis.md)           | Endpoint-by-endpoint analysis of the OpenAPI and sandbox probes                         |
| [research/figma-audit.md](research/figma-audit.md)             | Pages, Design Walkthrough, tokens, components, screen inventory                         |
| [research/nextjs-16-caching.md](research/nextjs-16-caching.md) | Next.js 16.4 Cache Components, prefetching, proxy, TanStack interop, with doc citations |

## Source material (external)

- Role brief, Project Scope and PRD (Google Docs from Talent Nation).
- Figma: original `lvhOGOmnrBQYJDRNdbIP9D`, working copy `0VkE1MTDYNPGwBUcRXUxj8`.
- API Swagger: `https://paysplit-be-dev-14573850302.europe-west1.run.app/docs`.
- Submission checklist: Talent Nation practical-project page. Deadline **2026-12-04 10:54**.
