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

test("both grocery plans use one budget check", async ({ page }) => {
  await page.goto("/goals");
  await page.getByRole("link", { name: /Keep today’s online grocery cart within budget/ }).click();
  await expect(page).toHaveURL(/\/goals\/stay-within-your-grocery-budget$/);
  await expect(page.getByText("Set a limit before you shop", { exact: true })).toBeVisible();
  await expect(page.getByText("Today, before trimming the cart", { exact: true })).toBeVisible();
  await expect(page.getByText(/Compare the first full cart’s item subtotal/)).toHaveCount(1);
  await expect(page.locator("article h2")).toHaveText([
    "Write an itemized list",
    "Predict one dollar total",
  ]);
  await expect(page.getByText("The study gives no success rate for this target.")).toHaveCount(2);
});

test("voice and text share one closeness check", async ({ page }) => {
  await page.goto("/goals");
  await page.getByRole("link", { name: /Feel closer to a friend in five minutes/ }).click();
  await expect(page).toHaveURL(/\/goals\/feel-closer-to-a-friend$/);
  await expect(page.getByText("Share one good moment each", { exact: true })).toBeVisible();
  await expect(page.getByText(/Immediately after today’s five-minute chat/)).toBeVisible();
  await expect(page.getByText(/Report only Met for a rise of at least 1 point/)).toHaveCount(1);
  await expect(page.locator("article h2")).toHaveText(["Talk by voice", "Text in real time"]);
  await expect(page.getByText("The study gives no success rate for this target.")).toHaveCount(2);
});

test("both vocabulary schedules share one recall test", async ({ page }) => {
  await page.goto("/goals");
  await page.getByRole("link", { name: /Remember 15 new words in another language/ }).click();
  await expect(page).toHaveURL(/\/goals\/remember-new-words-in-a-week$/);
  await expect(page.getByText("Practice the same 20 words", { exact: true })).toBeVisible();
  await expect(page.getByText("One week from today", { exact: true })).toBeVisible();
  await expect(page.getByText(/Report only Met for 15–20 or Missed for 0–14/)).toHaveCount(1);
  await expect(page.locator("article h2")).toHaveText([
    "Practice for 10 minutes on three days",
    "Practice for 30 minutes in one sitting",
  ]);
  await expect(page.getByText("The study gives no success rate for this target.")).toHaveCount(2);
});

test("both bedtime lists share one morning sleep check", async ({ page }) => {
  await page.goto("/goals");
  await page.getByRole("link", { name: /Fall asleep within 20 minutes tonight/ }).click();
  await expect(page).toHaveURL(/\/goals\/fall-asleep-within-twenty-minutes$/);
  await expect(page.getByText("Write for five minutes before lights out")).toBeVisible();
  await expect(page.getByText("Tomorrow morning when you wake up")).toBeVisible();
  await expect(page.getByText(/Report only Met for 20 minutes or less/)).toHaveCount(1);
  await expect(page.locator("article h2")).toHaveText([
    "List tasks still to do",
    "List tasks already done",
  ]);
  await expect(page.getByText("The study gives no success rate for this target.")).toHaveCount(2);
});

test("both shopping breaks use the same 24-hour purchase check", async ({ page }) => {
  await page.goto("/goals");
  await page.getByRole("link", { name: /Wait 24 hours before an impulse buy/ }).click();
  await expect(page).toHaveURL(/\/goals\/wait-a-day-before-an-impulse-buy$/);
  await expect(page.getByText("Take a three-minute shopping break")).toBeVisible();
  await expect(page.getByText("24 hours after starting the pause")).toBeVisible();
  await expect(page.getByText(/Met for no purchase or Missed for any purchase/)).toHaveCount(1);
  await expect(page.locator("article h2")).toHaveText([
    "List reasons to buy or wait",
    "List places from A to Z",
  ]);
  await expect(page.getByText("The study gives no success rate for this target.")).toHaveCount(2);
});

test("both replies use the same rating from the friend", async ({ page }) => {
  await page.goto("/goals");
  await page.getByRole("link", { name: /Help a friend feel understood today/ }).click();
  await expect(page).toHaveURL(/\/goals\/help-a-friend-feel-understood$/);
  await expect(page.getByText("Listen for four minutes")).toBeVisible();
  await expect(page.getByText("Right after your one-sentence reply today")).toBeVisible();
  await expect(page.getByText(/Met for 8 to 10 or Missed for 0 to 7/)).toHaveCount(1);
  await expect(page.locator("article h2")).toHaveText([
    "Sum up their main concern",
    "Suggest one practical next step",
  ]);
  await expect(page.getByText("The study gives no success rate for this target.")).toHaveCount(2);
});

test("both vibration settings use the same phone check outcome", async ({ page }) => {
  await page.goto("/goals");
  await page.getByRole("link", { name: /Work for 30 minutes without checking your phone/ }).click();
  await expect(page).toHaveURL(/\/goals\/work-thirty-minutes-without-checking-your-phone$/);
  await expect(page.getByText("Set up one 30-minute work session")).toBeVisible();
  await expect(page.getByText("At the end of today’s 30-minute session")).toBeVisible();
  await expect(page.getByText(/Met for zero checks or Missed for one or more/)).toHaveCount(1);
  await expect(page.locator("article h2")).toHaveText([
    "Turn app vibration off",
    "Turn app vibration on",
  ]);
  await expect(page.getByText("The study gives no success rate for this target.")).toHaveCount(2);
});

test("both card sorts use the same verified subscription count", async ({ page }) => {
  await page.goto("/goals");
  await page.getByRole("link", { name: /Find a monthly subscription you missed/ }).click();
  await expect(page).toHaveURL(/\/goals\/find-a-monthly-subscription-you-missed$/);
  await expect(page.getByText("Review one card for monthly charges")).toBeVisible();
  await expect(page.getByText("At the end of today’s 15-minute review")).toBeVisible();
  await expect(page.getByText(/Met for at least one or Missed for zero/)).toHaveCount(1);
  await expect(page.locator("article h2")).toHaveText([
    "Sort by merchant name",
    "Sort by charge amount",
  ]);
  await expect(page.getByText("The study gives no success rate for this target.")).toHaveCount(2);
});

test("both walking routes use the same change in tension", async ({ page }) => {
  await page.goto("/goals");
  await page.getByRole("link", { name: /Feel less tense after a 15-minute walk/ }).click();
  await expect(page).toHaveURL(/\/goals\/feel-less-tense-after-a-short-walk$/);
  await expect(page.getByText("Take one easy 15-minute walk")).toBeVisible();
  await expect(page.getByText("Immediately after today’s 15-minute walk")).toBeVisible();
  await expect(page.getByText(/Met for a drop of 2 or more points/)).toHaveCount(1);
  await expect(page.locator("article h2")).toHaveText([
    "Walk through a leafy park",
    "Walk along a neighborhood street",
  ]);
  await expect(page.getByText("The study gives no success rate for this target.")).toHaveCount(2);
});

test("both first conversations use the same interest rating", async ({ page }) => {
  await page.goto("/goals");
  await page.getByRole("link", { name: /Meet someone you’d like to talk to again/ }).click();
  await expect(page).toHaveURL(/\/goals\/meet-someone-you-would-talk-to-again$/);
  await expect(page.getByText("Take turns sharing a favorite activity")).toBeVisible();
  await expect(page.getByText("Immediately after today’s 10-minute conversation")).toBeVisible();
  await expect(page.getByText(/Met for 8 to 10 or Missed for 0 to 7/)).toHaveCount(1);
  await expect(page.locator("article h2")).toHaveText([
    "Ask what the activity involves",
    "Ask why the activity matters",
  ]);
  await expect(page.getByText("The study gives no success rate for this target.")).toHaveCount(2);
});

test("both rehearsals share one next-day speaking test", async ({ page }) => {
  await page.goto("/goals");
  await page.getByRole("link", { name: /Give a two-minute talk without notes/ }).click();
  await expect(page).toHaveURL(/\/goals\/give-a-short-talk-without-notes$/);
  await expect(page.getByText("Rehearse the same five points twice")).toBeVisible();
  await expect(page.getByText("24 hours after practice")).toBeVisible();
  await expect(page.getByText(/Met for all five or Missed for 0 to 4/)).toHaveCount(1);
  await expect(page.locator("article h2")).toHaveText([
    "Keep your notes in sight",
    "Cover your notes",
  ]);
  await expect(page.getByText("The study gives no success rate for this target.")).toHaveCount(2);
});

test("both card forecasts use one absolute dollar gap", async ({ page }) => {
  await page.goto("/goals");
  await page.getByRole("link", { name: /Predict a week of card spending within \$25/ }).click();
  await expect(page).toHaveURL(/\/goals\/predict-a-week-of-card-spending$/);
  await expect(page.getByText("Make one forecast for one card")).toBeVisible();
  await expect(page.getByText("After seven full days starting tomorrow")).toBeVisible();
  await expect(page.getByText(/Met for \$25 or less or Missed for more/)).toHaveCount(1);
  await expect(page.locator("article h2")).toHaveText([
    "Think about what will stay the same",
    "Think about what might change",
  ]);
  await expect(page.getByText("The study gives no success rate for this target.")).toHaveCount(2);
});

test("both soups share the same hunger check", async ({ page }) => {
  await page.goto("/goals");
  await page.getByRole("link", { name: /Feel less hungry after a bowl of soup/ }).click();
  await expect(page).toHaveURL(/\/goals\/ease-lunchtime-hunger-with-soup$/);
  await expect(page.getByText("Start lunch with 300 g of vegetable soup")).toBeVisible();
  await expect(page.getByText("15 minutes after the first spoonful")).toBeVisible();
  await expect(page.getByText(/Met for a drop of 2 or more points/)).toHaveCount(1);
  await expect(page.locator("article h2")).toHaveText([
    "Keep the vegetables in pieces",
    "Blend the soup until smooth",
  ]);
  await expect(page.getByText("The study gives no success rate for this target.")).toHaveCount(2);
});

test("both virtual dates use the same joint enjoyment check", async ({ page }) => {
  await page.goto("/goals");
  await page.getByRole("link", { name: /Have a 12-minute date you both enjoy/ }).click();
  await expect(page).toHaveURL(/\/goals\/enjoy-a-short-date-at-home$/);
  await expect(page.getByText("Take a virtual walk together")).toBeVisible();
  await expect(page.getByText("Right after the 12-minute date")).toBeVisible();
  await expect(page.getByText(/Met if both score 8 or higher and Missed otherwise/)).toHaveCount(1);
  await expect(page.locator("article h2")).toHaveText([
    "Replay the same street",
    "Explore a different street",
  ]);
  await expect(page.getByText("The study gives no success rate for this target.")).toHaveCount(2);
});

test("both reading plans count the same seven evenings", async ({ page }) => {
  await page.goto("/goals");
  await page.getByRole("link", { name: /Read for 10 minutes on five/ }).click();
  await expect(page).toHaveURL(/\/goals\/read-on-five-days-this-week$/);
  await expect(page.getByText("Set aside 10 minutes to read")).toBeVisible();
  await expect(page.getByText("After the seventh evening")).toBeVisible();
  await expect(page.getByText(/Met for 5 to 7 days or Missed for 0 to 4/)).toHaveCount(1);
  await expect(page.locator("article h2")).toHaveText([
    "Start at a set time",
    "Start after a daily routine",
  ]);
  await expect(page.getByText("The study gives no success rate for this target.")).toHaveCount(2);
});
