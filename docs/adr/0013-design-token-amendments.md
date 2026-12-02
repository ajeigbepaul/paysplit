# ADR-0013: Design-token and UI-stack amendments found while building the design system

- **Status:** Accepted
- **Date:** 2026-12-02
- **Deciders:** Frontend engineer (Phase 1)
- **Related:** amends [ADR-0007](0007-ui-stack-and-design-tokens.md); [FIGMA-GAPS.md](../FIGMA-GAPS.md) G-14, G-15; [research/figma-audit.md](../research/figma-audit.md) §3, §7; `src/styles/tokens.css`, `src/styles/tokens.test.ts`

## Context

Phase 1 built `src/styles/tokens.css` and the `components/ui` primitives from ADR-0007. Measuring every pairing with the WCAG formula (now an automated test, `src/styles/tokens.test.ts`) showed that a few ADR-0007 rules cannot hold as written, and that some stack details differ from what was installed in Phase 0:

| ADR-0007 says                                                         | What we measured / found                                                                                                                                                                                                                  |
| --------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Primary button: Primary 850 label; hover/pressed fill Primary 600/700 | Primary 850 on Primary 600 is **3.37:1** and on Primary 700 **2.10:1**. Both fail AA for 16 px text, so the hover and pressed states would break the label.                                                                               |
| Muted text, placeholders and helper text: neutral Gray 700            | The Figma form layers use the **cool** Untitled-style "Gray/xxx" ramp (audit §7), not the neutral swatches. Its 600 (`#475467`, 7.69:1) and 500 (`#667085`, 4.97:1) both pass and match the designs; neutral Gray 700 would look off-hue. |
| Icons from `iconsax-react`                                            | The dependency added in Phase 0 is **`iconsax-reactjs`**: the same Iconsax set and API (`variant`, `size`, `color`, `currentColor` default).                                                                                              |
| Toast via Radix                                                       | Phase 0 installed **sonner**, which gives an accessible live region, stacking and swipe-to-dismiss with less code.                                                                                                                        |
| Primitives scaffolded with the shadcn CLI                             | We wrote them directly against the unified **`radix-ui`** package with `cva`, following shadcn conventions. No CLI step or generated config.                                                                                              |

## Decision

1. **Primary button states go lighter, not darker.** Fill Primary 500 with a Primary 850 label (**5.07:1**). Hover is Primary 400 (**6.18:1**), pressed is Primary 300 (**7.50:1**). The fallback in ADR-0007 (Primary 700 fill with white text, 6.36:1) is not used: it changes the dominant colour of every call-to-action, which is a larger departure from Figma than changing the label colour.
2. **Secondary text uses the cool-grey ramp, named `ink-*`.** `ink` avoids a clash with the neutral `gray-*` ramp. Tailwind's default palette is cleared (`--color-*: initial`), so only Figma colours exist. Semantic aliases:
   - `text-muted` = ink-600 `#475467`
   - `text-subtle` (placeholders, helper text) = ink-500 `#667085`
3. **Status text shades are derived, not picked.** Each keeps its Figma accent hue; only the HSL lightness is lowered until the colour reaches ≥4.5:1 on white, on the page surface `#F7F7F7` and on its own 10% tint. The values are listed in FIGMA-GAPS G-14. The same rule, at ≥3:1 on a 14% tint, gives the wallet-accent icon colours.
4. **Non-text contrast (WCAG 1.4.11):**
   - The switch's off track and the checkbox border use ink-500 (4.97:1), not the Figma light grey.
   - Text inputs keep the Figma ink-300 border (1.47:1). They are identified by their visible label and the xs shadow, and they get the focus ring.
5. **Focus ring:** a 2 px Primary 700 `outline` with a 2 px `outline-offset`, set once in `globals.css` for `:focus-visible`. The gap shows the surface behind it, so it does not force a white halo. Primary 700 is ≥5.8:1 on every light surface we use. An outline, unlike a box-shadow, also survives Windows High Contrast.
6. **Stack details:** `iconsax-reactjs` for icons, `sonner` for toasts (wrapped in `components/ui/toaster.tsx`), and primitives hand-written on `radix-ui` + `cva` + `tailwind-merge` (`lib/utils/cn.ts` teaches tailwind-merge our custom font-size, radius and shadow tokens).
7. **Every pairing is tested.** `src/styles/tokens.test.ts` parses `tokens.css` and asserts each pairing we ship. `src/styles/palette.ts`, the hex list used by `/design-system`, is checked against `tokens.css` so the two cannot drift.

## Consequences

- **Positive:**
  - All button states, statuses and secondary text pass AA, and the build fails if a token change breaks one.
  - The look stays close to Figma, which used a bright fill and cool-grey form text.
- **Negative / trade-offs:**
  - The hover state lightens. That is a convention change from Figma's "Hover/Pressed" frame, which we could not measure exactly.
  - The switch and checkbox outlines are darker than the Figma light grey.
  - Input borders remain below 3:1, a documented, deliberate choice.
- **Follow-ups:**
  - Phase 5 charts read wallet colours from `palette.ts` (or `var(--color-wallet-*)`; the colour block is `@theme static`, so the variables are always emitted).
  - If a reviewer flags the input borders, switch `--color-border-input` to ink-400 or ink-500. It is a one-line change.

## Alternatives considered

| Option                                               | Why not chosen                                                                                |
| ---------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| Primary 700 fill with white text (ADR-0007 fallback) | Passes (6.36:1) but replaces the brand blue on every CTA; further from Figma.                 |
| Keep Primary 600/700 hover fills, white label        | White on Primary 600 is 3.96:1 (fails for 16 px medium text).                                 |
| Neutral Gray 700 for muted text                      | Passes, but its hue doesn't match the cool-grey form text in the Figma layers.                |
| Name the cool ramp `slate-*`                         | Collides with Tailwind's built-in `slate`, so readers can't tell if it is ours or Tailwind's. |
| Radix Toast                                          | More code for the same result; sonner was already a dependency.                               |
