import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

/**
 * The living style guide renders every primitive in its states, so one axe
 * scan here covers the design system (ADR-0007, ADR-0009).
 */
const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

async function expectNoBlockingViolations(page: Page, include?: string) {
  let builder = new AxeBuilder({ page }).withTags(WCAG_TAGS);
  if (include) builder = builder.include(include);
  const results = await builder.analyze();
  const blocking = results.violations.filter(
    (v) => v.impact === "serious" || v.impact === "critical",
  );
  expect(blocking, JSON.stringify(blocking, null, 2)).toEqual([]);
}

test.describe("/design-system", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/design-system");
    await expect(page.getByRole("heading", { level: 1, name: "Design system" })).toBeVisible();
  });

  test("is not indexed", async ({ page }) => {
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  });

  test("has no serious or critical axe violations", async ({ page }) => {
    await expectNoBlockingViolations(page);
  });

  test("table loading and empty states have no violations", async ({ page }) => {
    const state = page.getByRole("radiogroup", { name: "Table state" });
    await state.getByRole("radio", { name: "Loading" }).click();
    await expectNoBlockingViolations(page, "#data");
    await state.getByRole("radio", { name: "Empty" }).click();
    await expect(page.getByText("No transactions yet").first()).toBeAttached();
    await expectNoBlockingViolations(page, "#data");
  });

  test("dialog traps focus, passes axe and closes on Escape", async ({ page }) => {
    const trigger = page.getByRole("button", { name: "Open dialog" });
    await trigger.click();
    const dialog = page.getByRole("dialog", { name: "Create New Wallet" });
    await expect(dialog).toBeVisible();
    await expectNoBlockingViolations(page);
    for (let i = 0; i < 8; i += 1) {
      await page.keyboard.press("Tab");
      await expect(dialog.locator(":focus")).toHaveCount(1);
    }
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test("combobox opens with options and passes axe", async ({ page }) => {
    const bank = page.getByRole("combobox", { name: "Bank" });
    await bank.click();
    await bank.fill("zen");
    await expect(page.getByRole("option", { name: "Zenith Bank" })).toBeVisible();
    await expectNoBlockingViolations(page);
    await page.keyboard.press("Enter");
    await expect(bank).toHaveValue("Zenith Bank");
  });

  test("OTP accepts a pasted code", async ({ page, context, browserName }) => {
    test.skip(browserName !== "chromium", "Clipboard permissions are Chromium-only here");
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    const group = page.getByRole("group", { name: "Verification code" }).first();
    const first = group.getByRole("textbox", { name: "Digit 1 of 6" });
    await first.focus();
    await page.evaluate(() => navigator.clipboard.writeText("123456"));
    await page.keyboard.press("ControlOrMeta+V");
    await expect(group.getByRole("textbox", { name: "Digit 6 of 6" })).toHaveValue("6");
  });
});
