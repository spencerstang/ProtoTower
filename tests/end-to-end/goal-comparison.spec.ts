import { test, expect } from "@playwright/test";
import { requestAndConfirm } from "../support/auth";
test("a member tries a sourced tower and contributes one follow-up", async ({ page, request }) => {
  test.setTimeout(90000);
  await requestAndConfirm(page, request, "penny-comparison@example.test");
  await page.goto("/goals/skip-an-impulse-buy");
  await expect(
    page.getByRole("heading", { name: "Keep your cash at the candy counter" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Try this tower: Carry four quarters" }).click();
  await expect(page.getByRole("heading", { name: "Your comparison result" })).toBeVisible();
  await page.getByLabel("How did it go?").selectOption("met");
  await page.getByRole("button", { name: "Share comparison result" }).click();
  await expect(page.getByText("Comparison result saved.")).toBeVisible();
  await page.goto("/goals/skip-an-impulse-buy");
  await expect(
    page
      .getByRole("article")
      .filter({ has: page.getByRole("heading", { name: "Carry four quarters" }) }),
  ).toContainText("1 started · 1 reported · 1 met");
});
