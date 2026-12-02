# ADR-0004: Money is integer kobo end-to-end; one money module

- **Status:** Accepted
- **Date:** 2026-12-02
- **Related:** Scope §5 ("no floating-point money; currency explicit"), PRD FR-15/FR-19, [API findings A5](../API-FINDINGS.md)

## Context

- The API sends and expects every amount as an **integer number of kobo** (₦850,000 = `85000000`).
- The currency is NGN only.
- A split rule's `value` changes unit with `method`: kobo when `fixed`, a percent with up to 2 decimals when `percentage`.
- Floating-point maths on currency causes rounding bugs (`0.1 + 0.2`), and the scope grades money correctness explicitly.

## Decision

All money logic goes through `src/lib/money.ts`. No other module does arithmetic on amounts.

- **State holds kobo integers only** (`type Kobo = number & { __brand: 'Kobo' }`).
- **Input:** `parseNairaToKobo(input: string): Kobo | null`.
  - Pure string parsing: strip `₦`, commas and spaces; split on `.`; allow at most 2 decimal places; reject negative or non-numeric input.
  - The result is computed as `naira * 100 + kobo` in integers, never with `parseFloat`.
- **Output:** `formatKobo(k, opts?)` uses `Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN' })`. The formatter instance is cached. There's an option to hide decimals for whole-naira display (Figma shows `₦850,000`).
- **Percent:** `parsePercent(input): number | null`, between 0 and 100 with ≤2 dp. Kept as a number only at the API boundary.
- **Projection:** `projectAllocation(rules, baselineKobo)`.
  - Fixed values are added as-is. Percentages become `Math.floor(baseline * pct / 100)`: always round **down**, so a preview can never exceed the funds available.
  - Used **only** for the split-rule form preview and the over-allocation warning. Split-run amounts are always shown exactly as the server reports them.
- **Display** uses `tabular-nums`. Negative amounts get a sign and colour plus text, not colour alone.
- Unit tests cover parsing edge cases (`"1,000"`, `"1000.5"`, `"1000.555"`, `"."`, `"-5"`, very large values up to `Number.MAX_SAFE_INTEGER`).

## Consequences

- **Positive:** float money is impossible by construction, and there's one place to test and review.
- **Negative:** a branded type adds a little friction at the boundaries.
- **Note:** amounts above about ₦90 trillion would exceed safe integers. That's acceptable for v1, and documented.

## Alternatives considered

| Option                           | Why not chosen                                                                                     |
| -------------------------------- | -------------------------------------------------------------------------------------------------- |
| `dinero.js` / `big.js`           | Correct, but adds weight for a single-currency integer domain. Integer kobo plus `Intl` is enough. |
| Store naira as decimals in state | Invites float bugs and contradicts the API contract.                                               |
