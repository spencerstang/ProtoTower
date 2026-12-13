import { test, expect } from "@playwright/test";
import { requestAndConfirm } from "../support/auth";
test("a member tries a sourced tower and contributes one follow-up", async ({ page, request }) => {
  test.setTimeout(90000);
  await requestAndConfirm(page, request, "penny-comparison@example.test");
  await page.goto("/goals/reach-out-to-an-old-friend");
  await expect(
    page.getByRole("heading", { name: "Say hello to an old friend today" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Try this tower: Warm up by messaging friends" }).click();
  await expect(page.getByRole("heading", { name: "Your comparison result" })).toBeVisible();
  await page.getByLabel("How did it go?").selectOption("met");
  await page.getByRole("button", { name: "Share comparison result" }).click();
  await expect(page.getByText("Comparison result saved.")).toBeVisible();
  await page.goto("/goals/reach-out-to-an-old-friend");
  await expect(
    page
      .getByRole("article")
      .filter({ has: page.getByRole("heading", { name: "Warm up by messaging friends" }) }),
  ).toContainText("1 started · 1 reported · 1 met");
});

test("the two savings plans share one seven-day outcome", async ({ page }) => {
  await page.goto("/goals");
  await page.getByRole("link", { name: /Set aside \$10 for a future expense this week/ }).click();
  await expect(page).toHaveURL(/\/goals\/save-ten-dollars-this-week$/);
  await expect(page.getByText("Start with an empty envelope", { exact: true })).toBeVisible();
  await expect(page.getByText("At the end of day 7", { exact: true })).toBeVisible();
  await expect(page.locator("article h2")).toHaveText([
    "Name the expense in your reminder",
    "Keep your reminder general",
  ]);
});
