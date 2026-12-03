import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

/**
 * Colour contrast is excluded on purpose: the owner kept Figma's colours where a few
 * miss AA (primary button labels, links, success green, grey tab labels). Each pair is
 * logged in docs/FIGMA-GAPS.md G-14 and pinned by src/styles/tokens.test.ts. Every
 * other WCAG rule still runs.
 */
const DISABLED_RULES = ["color-contrast"];

/** Fails on any serious or critical axe violation, optionally within `include`. */
export async function expectNoBlockingViolations(page: Page, include?: string) {
  let builder = new AxeBuilder({ page }).withTags(WCAG_TAGS).disableRules(DISABLED_RULES);
  if (include) builder = builder.include(include);
  const results = await builder.analyze();
  const blocking = results.violations.filter(
    (v) => v.impact === "serious" || v.impact === "critical",
  );
  expect(blocking, JSON.stringify(blocking, null, 2)).toEqual([]);
}
