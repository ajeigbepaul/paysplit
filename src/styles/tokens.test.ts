import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

import { contrastRatio, parseColorTokens } from "./contrast";
import { accents, ramps, statusPairs, walletAccents } from "./palette";

const css = readFileSync(resolve(process.cwd(), "src/styles/tokens.css"), "utf8");
const t = parseColorTokens(css);

function color(name: string): string {
  const value = t[name];
  if (!value) throw new Error(`Missing token --color-${name}`);
  return value;
}

/** [foreground, background, minimum ratio, what it is] */
type Pair = [string, string, number, string];

const TEXT = 4.5; // WCAG 1.4.3 normal text
const UI = 3; // WCAG 1.4.11 non-text / focus indicator

const lightSurfaces = ["white", "surface", "surface-sunken"];

const pairs: Pair[] = [
  // Body text
  ...lightSurfaces.flatMap((bg): Pair[] => [
    ["text", bg, TEXT, "primary text"],
    ["text-muted", bg, TEXT, "muted text"],
    ["text-subtle", bg, TEXT, "placeholder / helper text"],
    ["text-table-header", bg, TEXT, "table header"],
    ["focus", bg, UI, "focus ring"],
  ]),
  ["focus", "primary-50", UI, "focus ring on tint"],

  // Buttons
  // The resting primary label is a documented deviation (see the test below).
  ["on-brand", "primary-700", TEXT, "primary button pressed"],
  ["brand-strong", "white", TEXT, "secondary button label"],
  ["brand-strong", "primary-100", TEXT, "secondary button pressed"],
  ["white", "error-text", TEXT, "destructive button / count badge"],
  ["white", "error-strong", TEXT, "destructive button hover"],

  // Status pills, alerts and badges: text on its tint, on white and on the page
  // Success uses Figma's badge green, a documented deviation (test below).
  ...["warning", "error", "info"].flatMap((s): Pair[] => [
    [`${s}-text`, `${s}-bg`, TEXT, `${s} pill`],
    [`${s}-text`, "white", TEXT, `${s} text on white`],
    [`${s}-text`, "surface", TEXT, `${s} text on page`],
  ]),
  ["neutral-text", "neutral-bg", TEXT, "neutral pill"],
  ["text", "success-bg", TEXT, "alert body text"],
  ["text", "warning-bg", TEXT, "alert body text"],
  ["text", "error-bg", TEXT, "alert body text"],
  ["text", "info-bg", TEXT, "alert body text"],

  // Controls
  ["ink-500", "white", UI, "switch off track / checkbox border"],
  ["brand-strong", "white", UI, "switch on track / checked checkbox"],
  ["primary-850", "primary-100", TEXT, "avatar initials"],
  ["white", "ink-900", TEXT, "tooltip"],

  // Wallet accents: icon on its tint
  ...["green", "orange", "purple", "blue", "red", "yellow", "teal", "pink"].map((w): Pair => [
    `wallet-${w}-fg`,
    `wallet-${w}-bg`,
    UI,
    `${w} wallet icon`,
  ]),
];

describe("design tokens meet WCAG 2.2 AA", () => {
  it.each(pairs)("%s on %s ≥ %s (%s)", (fg, bg, min) => {
    expect(contrastRatio(color(fg), color(bg))).toBeGreaterThanOrEqual(min);
  });

  it("uses Figma's white primary label: an owner-approved deviation below AA (FIGMA-GAPS G-14)", () => {
    expect(color("on-brand")).toBe("#ffffff");
    expect(contrastRatio(color("on-brand"), color("brand"))).toBeCloseTo(2.63, 1);
  });

  it("uses Figma's badge green for success: an owner-approved deviation below AA (FIGMA-GAPS G-14)", () => {
    expect(color("success-text")).toBe("#589e67");
    expect(color("success-bg")).toBe("#eef5f0");
    expect(contrastRatio(color("success-text"), color("success-bg"))).toBeCloseTo(2.92, 1);
  });

  it("uses Figma's Primary 500 for links: an owner-approved deviation below AA (FIGMA-GAPS G-14)", () => {
    expect(color("text-link")).toBe(color("primary-500"));
  });

  it("keeps the Figma primary fill for the primary button", () => {
    expect(color("brand")).toBe("#33a7f5");
    expect(color("primary-500")).toBe(color("brand"));
  });

  it("documents the Figma pairings that fail AA (and so are not used for text)", () => {
    expect(contrastRatio("#ffffff", color("primary-500"))).toBeLessThan(TEXT);
    expect(contrastRatio(color("gray-500"), "#ffffff")).toBeLessThan(TEXT);
    expect(contrastRatio(color("green"), "#ffffff")).toBeLessThan(TEXT);
    expect(contrastRatio(color("orange"), "#ffffff")).toBeLessThan(TEXT);
    expect(contrastRatio(color("red"), "#ffffff")).toBeLessThan(TEXT);
  });
});

describe("contrastRatio", () => {
  it("matches known WCAG values", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 5);
    expect(contrastRatio("#ffffff", "#ffffff")).toBeCloseTo(1, 5);
    // ADR-0007 table
    expect(contrastRatio("#0f324a", "#33a7f5")).toBeCloseTo(5.07, 2);
    expect(contrastRatio("#ffffff", "#1f6493")).toBeCloseTo(6.36, 2);
  });
});

describe("palette.ts mirrors tokens.css", () => {
  const entries: [string, string][] = [
    ...Object.values(ramps).flatMap((ramp) => ramp.map(([n, h]): [string, string] => [n, h])),
    ...accents.map(([n, h]): [string, string] => [n, h]),
    ...statusPairs.flatMap((p): [string, string][] => [
      [p.bg[0], p.bg[1]],
      [p.text[0], p.text[1]],
    ]),
    ...Object.entries(walletAccents).flatMap(([name, v]): [string, string][] => [
      [`wallet-${name}`, v.base],
      [`wallet-${name}-bg`, v.bg],
      [`wallet-${name}-fg`, v.fg],
    ]),
  ];
  it.each(entries)("%s is %s", (token, hex) => {
    expect(color(token)).toBe(hex);
  });
});
