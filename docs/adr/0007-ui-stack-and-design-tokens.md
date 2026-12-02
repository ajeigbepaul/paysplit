# ADR-0007: UI stack (Tailwind v4 + Radix primitives + Iconsax) and the token/contrast policy

- **Status:** Accepted
- **Date:** 2026-12-02
- **Related:** [research/figma-audit.md](../research/figma-audit.md), [FIGMA-GAPS.md](../FIGMA-GAPS.md) G-14, Brief §3 (Figma fidelity, WCAG 2.2 AA)

## Context

- Figma is the UI source of truth. It defines a Primary 50–850 ramp, a Gray 50–850 ramp, red, green and orange accents, a spacing scale, **Inter**, named text styles (e.g. `Text Font/H1` 48/58) and **Iconsax** icons.
- The brief also requires **WCAG 2.2 AA**, and several Figma colour pairings fail it. Contrast ratios against white, measured with the WCAG formula:

| Pairing                                         | Ratio | AA normal text (4.5) | AA large text / UI (3.0) |
| ----------------------------------------------- | ----- | -------------------- | ------------------------ |
| White on Primary 500 `#33A7F5` (primary button) | 2.63  | ✗                    | ✗                        |
| White on Primary 600 `#2986C4`                  | 3.96  | ✗                    | ✓                        |
| White on Primary 700 `#1F6493`                  | 6.36  | ✓                    | ✓                        |
| Primary 850 `#0F324A` on Primary 500            | 5.07  | ✓                    | ✓                        |
| Gray 500 `#9A9A9A` text                         | 2.81  | ✗                    | ✗                        |
| Gray 600 `#7C7C7C` text                         | 4.17  | ✗                    | ✓                        |
| Gray 700 `#5F5F5F` text                         | 6.39  | ✓                    | ✓                        |
| Green `#34C759` as text                         | 2.22  | ✗                    | ✗                        |
| Orange `#FF9538` as text                        | 2.19  | ✗                    | ✗                        |
| Red `#FF383C` as text                           | 3.57  | ✗                    | ✓                        |

## Decision

### Stack

- **Tailwind CSS v4.** Tokens live as CSS variables in `src/styles/tokens.css` (`@theme`): colour ramps, semantic aliases, the spacing scale `0…100`, radii, shadows and the type scale.
- **Radix UI primitives**, scaffolded with shadcn/ui so the source lives in our repo under `components/ui`. Used for Dialog, Select/Combobox, Tabs, RadioGroup, Switch, Popover, Tooltip, DropdownMenu and Toast.
  - Radix provides focus trapping, ARIA and keyboard support. We restyle everything to Figma.
- **`class-variance-authority`** for component variants. Button variants match Figma: `primary | outline | ghost-link | inactive`, sizes `lg | sm`.
- **`iconsax-react`** for the icons, so they match Figma exactly. Icons are decorative (`aria-hidden`) unless they are the only label.
- **Inter** via `next/font/google` (self-hosted, no layout shift), with `font-variant-numeric: tabular-nums` for amounts.
- **Recharts** for the bar and donut charts, lazy-loaded. Each chart has a visually hidden data table for screen readers.

### Token and contrast policy

- **Semantic tokens map onto Figma tokens.** For example: `--color-brand` = Primary 500, `--color-brand-strong` = Primary 700, `--color-text` = text-primary-black, `--color-text-muted` = Gray 700.
- **Where Figma fails AA, we keep the Figma hue and darken the shade only where needed for contrast:**
  - **Primary button:**
    - Fill stays Primary 500 (brand fidelity), but the **label becomes Primary 850 `#0F324A`** (5.07:1). We'll confirm against the rendered screens.
    - Fallback if that reads poorly: fill Primary 700 with white text (6.36:1).
    - Hover and pressed use Primary 600 / 700 fills.
  - **Links and active nav underline/text:** Primary 700.
  - **Muted text, placeholders and helper text:** Gray 700 (not Gray 500 or 600).
  - **Status pills** keep the tinted backgrounds, but the **text uses darker shades** of green, orange and red at ≥4.5:1. Exact values are computed in Phase 1 and added to `tokens.css`. Status is always text plus an icon, never colour alone.
  - **Focus ring:** 2 px Primary 700 plus a 2 px white offset (≥3:1 on all surfaces).
- Every deviation is listed in `FIGMA-GAPS.md` (G-14) and the README's "Design deviations" section.

## Consequences

- **Positive:** faithful look and feel with measurable AA compliance; tokens are in one place.
- **Negative:** small, deliberate visual differences from Figma on button labels and muted text. They are justified and documented.

## Alternatives considered

| Option                     | Why not chosen                                                      |
| -------------------------- | ------------------------------------------------------------------- |
| MUI / Chakra / Mantine     | Opinionated styling we'd fight to match the Figma; heavier bundles. |
| Headless UI                | Fewer primitives than Radix (no Toast, fewer Popover features).     |
| Lucide icons               | Different visual language from the Figma (Iconsax).                 |
| Keep Figma colours exactly | Fails WCAG 2.2 AA, which is a graded requirement.                   |
