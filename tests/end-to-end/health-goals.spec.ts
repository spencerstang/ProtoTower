import { expect, test } from "@playwright/test";
test("health goals each offer two setup links", async ({ page }) => {
  await page.goto("/goals");
  for (const slug of ["weight-range", "blood-sugar", "sleep-apnea"]) {
    const link = page.locator('a[href="/towers/new/detailed?featured=' + slug + '-medicine"]');
    const group = page.locator("details").filter({ has: link });
    await group.locator("summary").click();
    await expect(link).toBeVisible();
    await expect(
      group.locator('a[href="/towers/new/detailed?featured=' + slug + '-routine"]'),
    ).toBeVisible();
  }
});
