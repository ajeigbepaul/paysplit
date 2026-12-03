import { expect, test } from "@playwright/test";

import { expectNoBlockingViolations } from "./axe";

test("home page renders and has no serious accessibility violations", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("main")).toBeVisible();
  await expectNoBlockingViolations(page);
});
