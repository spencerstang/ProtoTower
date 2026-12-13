import { expect, test, type Page } from "@playwright/test";
import { isSessionCookie, requestAndConfirm } from "../support/auth";
import { submitDetailedTower } from "../support/towers";

const alphaEmail = "tower-alpha@example.test";
const betaEmail = "tower-beta@example.test";

async function removeOwnedTowers(page: Page): Promise<void> {
  await page.goto("/towers");
  const towerPaths = await page.locator(".tower-grid a").evaluateAll((links) =>
    links.flatMap((link) => {
      const href = link.getAttribute("href");
      return href?.match(/^\/towers\/[0-9a-f-]{36}$/u) ? [href] : [];
    }),
  );

  for (const towerPath of towerPaths) {
    await page.goto(towerPath);
    await page.getByRole("button", { name: "Delete tower" }).click();
    await expect(page).toHaveURL(/\/towers\?status=deleted$/u);
  }

  await page.goto("/towers");
  await expect(page.getByRole("heading", { name: "Start with one goal." })).toBeVisible();
}

test("a new address creates an account without an invitation", async ({ page, request }) => {
  await requestAndConfirm(page, request, "quiet-launch-new-user@example.test");
  await expect(page.getByRole("heading", { name: "Personal towers." })).toBeVisible();
  await expect(page.getByText("Account", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Sign in" })).toHaveCount(0);

  await page.goto("/account");
  await page.getByText("Account management", { exact: true }).click();
  await expect(page.getByRole("link", { name: "Request account deletion" })).toHaveAttribute(
    "href",
    "/account-deletion",
  );
  await expect(page.getByLabel("Pseudonym")).toHaveValue("Radiant Lynx");
  await page.getByRole("button", { name: "Suggest another" }).click();
  await expect(page.getByLabel("Pseudonym")).toHaveValue("Steady Comet");
  await page.getByRole("button", { name: "Use this pseudonym" }).click();
  await expect(
    page.getByText("✓ Pseudonym saved. ProtoTower will address you as Steady Comet."),
  ).toBeVisible();
  await expect(page.getByText("Steady Comet", { exact: true })).toBeVisible();
});

test("scanner-safe sign-in persists isolated goal-specific towers", async ({
  browser,
  page: initialPage,
  request,
}) => {
  test.setTimeout(90_000);
  let page = initialPage;
  const alphaLink = await requestAndConfirm(page, request, alphaEmail);
  await removeOwnedTowers(page);
  const authCookies = (await page.context().cookies()).filter((cookie) =>
    isSessionCookie(cookie.name),
  );
  expect(authCookies.length).toBeGreaterThan(0);
  expect(authCookies.every((cookie) => cookie.httpOnly && cookie.sameSite === "Lax")).toBe(true);

  await page.getByRole("link", { name: "Create your first tower" }).click();
  await submitDetailedTower(page, "Sleep better");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Sleep better");
  const alphaTowerPath = new URL(page.url()).pathname;

  const choices = page.locator(".add-protocol-list > li");
  await expect(choices.filter({ hasText: "Desk movement breaks" })).toHaveCount(0);
  await expect(choices.filter({ hasText: "Weekly meal and activity coaching" })).toHaveCount(0);
  const firstSleep = "Andrew Huberman: Daily sleep-wake blueprint";
  const secondSleep = "Bryan Johnson: Pre-sleep resting-heart-rate routine";
  await choices.filter({ hasText: firstSleep }).getByRole("button").click();
  await expect(page.getByText("1 of 20 protocol blocks")).toBeVisible();
  await expect(choices.filter({ hasText: firstSleep })).toHaveCount(0);
  await choices.filter({ hasText: secondSleep }).getByRole("button").click();
  await expect(page.getByText("2 of 20 protocol blocks")).toBeVisible();
  await page
    .getByRole("button", { name: /Move .* down/u })
    .first()
    .click();
  await expect(
    page.getByRole("region", { name: "Dated practice blocks" }).getByRole("heading", { level: 3 }),
  ).toHaveText([secondSleep, firstSleep]);
  let practicedBlock = page.locator(".tower-item-list > li").filter({ hasText: secondSleep });
  await practicedBlock.getByRole("button", { name: `Record ${secondSleep} as practiced` }).click();
  await expect(page.getByText("Practice recorded.")).toBeVisible();
  await expect(page.locator(".practice-history-list > li")).toHaveCount(1);
  await page
    .locator(".tower-item-list > li")
    .filter({ hasText: secondSleep })
    .getByRole("button", { name: `Record ${secondSleep} as practiced` })
    .click();
  await expect(page.locator(".practice-history-list > li")).toHaveCount(1);
  await page.reload();
  await expect(page.getByRole("heading", { name: "Recorded practice" })).toBeVisible();

  await page.goto("/towers");
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/?status=signed-out$/u);
  await page.goto("/towers");
  await expect(page).toHaveURL(/\/sign-in$/u);

  const renewedContext = await browser.newContext();
  const renewedPage = await renewedContext.newPage();
  await requestAndConfirm(renewedPage, request, alphaEmail);
  await page.close();
  page = renewedPage;
  await page.goto(alphaTowerPath);
  await expect(page.locator(".practice-history-list > li")).toHaveCount(1);

  practicedBlock = page.locator(".tower-item-list > li").filter({ hasText: secondSleep });
  await practicedBlock.getByRole("button", { name: "Remove" }).click();
  await expect(page.getByText("1 of 20 protocol blocks")).toBeVisible();
  await expect(page.getByText("Removed from current tower")).toBeVisible();
  await page.getByRole("button", { name: `Undo ${secondSleep} practice on` }).click();
  await expect(page.getByText("Practice record removed.")).toBeVisible();
  await expect(page.getByRole("heading", { name: "No recent practice recorded" })).toBeVisible();

  const stalePage = await page.context().newPage();
  await stalePage.goto(alphaTowerPath);
  await page.getByLabel("Tower name").fill("Sleep deeply");
  await page.getByRole("button", { name: "Rename" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Sleep deeply");
  await stalePage.getByLabel("Tower name").fill("Stale overwrite");
  await stalePage.getByRole("button", { name: "Rename" }).click();
  await expect(stalePage.getByText("changed in another request")).toBeVisible();
  await expect(stalePage.getByRole("heading", { level: 1 })).toHaveText("Sleep deeply");
  await stalePage.close();
  await page.reload();
  await expect(page.getByText("1 of 20 protocol blocks")).toBeVisible();
  await page.getByRole("button", { name: `Record ${firstSleep} as practiced` }).click();
  await expect(page.locator(".practice-history-list > li")).toHaveCount(1);

  await page.goto("/towers/new");
  await submitDetailedTower(page, "Run a marathon");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Run a marathon");
  await page.goto("/towers");
  await expect(page.getByRole("link", { name: /Sleep deeply/u })).toBeVisible();
  await expect(page.getByRole("link", { name: /Run a marathon/u })).toBeVisible();

  await page.goto("/protocols");
  await page.getByLabel("Add to a private tower").first().selectOption({ label: "Run a marathon" });
  await page.getByRole("button", { name: "Add protocol" }).first().click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Run a marathon");
  await expect(page.getByText("1 of 20 protocol blocks")).toBeVisible();
  await expect(page.getByRole("heading", { name: "No recent practice recorded" })).toBeVisible();

  await page.goto("/towers/new");
  const xssTitle = '<img src=x onerror="alert(1)">';
  await submitDetailedTower(page, xssTitle);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(xssTitle);
  await expect(page.locator('img[src="x"]')).toHaveCount(0);
  await page.getByRole("button", { name: "Delete tower" }).click();
  await expect(page).toHaveURL(/\/towers\?status=deleted$/u);

  const betaContext = await browser.newContext();
  const betaPage = await betaContext.newPage();
  await requestAndConfirm(betaPage, request, betaEmail);
  await expect(betaPage.getByRole("heading", { name: "Start with one goal." })).toBeVisible();
  const crossOwnerResponse = await betaPage.goto(alphaTowerPath);
  expect(crossOwnerResponse?.status()).toBe(404);
  await expect(betaPage.getByRole("heading", { name: "Page not found" })).toBeVisible();
  await betaContext.close();

  await page.goto("/towers");
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/?status=signed-out$/u);
  await page.goto("/towers");
  await expect(page).toHaveURL(/\/sign-in$/u);

  const replayContext = await browser.newContext();
  const replayPage = await replayContext.newPage();
  await replayPage.goto(alphaLink);
  await replayPage.getByRole("button", { name: "Confirm sign-in" }).click();
  await expect(
    replayPage.getByRole("heading", { name: "This sign-in link cannot be confirmed" }),
  ).toBeVisible();
  await replayContext.close();
  await renewedContext.close();
});

test("one question starts a reviewed pair or a tower with a manual next step", async ({
  page,
  request,
}) => {
  await requestAndConfirm(page, request, "starter-flow@example.invalid");
  await page.goto("/towers/new");
  await page
    .getByRole("textbox", { name: "What would you like to accomplish?", exact: true })
    .fill("Sleep better");
  await page.getByRole("button", { name: "Start" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Sleep better");
  await expect(
    page.getByRole("link", { name: "Andrew Huberman: Daily sleep-wake blueprint" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Bryan Johnson: Pre-sleep resting-heart-rate routine" }),
  ).toBeVisible();
  await expect(page.getByRole("heading", { name: "Get outdoor morning light" })).toBeVisible();
  await expect(page.getByText("Never stare directly at the sun.")).toBeVisible();
  await expect(page.getByRole("heading", { name: "This week", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Outcome this week" })).toBeVisible();
  await expect(page.getByRole("button", { name: /Record .* as practiced/u })).toHaveCount(0);

  await page
    .getByRole("group", { name: "Andrew Huberman: Daily sleep-wake blueprint" })
    .getByLabel(/: Did this$/u)
    .check();
  await page
    .getByRole("group", { name: "Bryan Johnson: Pre-sleep resting-heart-rate routine" })
    .getByLabel(/: Skip$/u)
    .check();
  await page.getByRole("button", { name: "Save practice" }).click();
  await expect(page.getByText("Practice for this week was saved.")).toBeVisible();
  await page.getByRole("button", { name: "Save outcome" }).click();
  await expect(page.getByText("Outcome for this week was saved.")).toBeVisible();

  await page.goto("/towers/new");
  await page
    .getByRole("textbox", { name: "What would you like to accomplish?", exact: true })
    .fill("Work out 3x/week");
  await page.getByRole("button", { name: "Start" }).click();
  await expect(
    page.getByRole("link", { name: "Peter Attia: Centenarian Decathlon framework" }),
  ).toBeVisible();
  await expect(page.getByText("Tower draft", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Choose a second protocol from the catalog" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Rhonda Patrick: Sauna and heat exposure" }),
  ).toHaveCount(0);

  await page.goto("/towers/new");
  await page
    .getByRole("textbox", { name: "What would you like to accomplish?", exact: true })
    .fill("Work out, then sauna");
  await page.getByRole("button", { name: "Start" }).click();
  await expect(
    page.getByRole("heading", { name: "Cautions from the sauna routine" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Rhonda Patrick: Sauna and heat exposure" }),
  ).toBeVisible();

  await page.goto("/towers/new");
  await page
    .getByRole("textbox", { name: "What would you like to accomplish?", exact: true })
    .fill("Save for a kitchen renovation");
  await page.getByRole("button", { name: "Start" }).click();
  await expect(
    page.getByRole("heading", { name: "Your goal is saved. Choose your next step." }),
  ).toBeVisible();
  await expect(
    page.getByText("It has not generated a plan or recommended a treatment."),
  ).toBeVisible();
  await expect(page.getByRole("heading", { name: "Get outdoor morning light" })).toHaveCount(0);
  const unmatchedPath = new URL(page.url()).pathname;
  await page.getByRole("link", { name: "Set up this tower yourself", exact: true }).click();
  await expect(page).toHaveURL((url) => url.pathname === `${unmatchedPath}/setup`);
  await expect(page.getByRole("textbox", { name: "Goal (required)", exact: true })).toHaveValue(
    "Save for a kitchen renovation",
  );
  await page
    .getByRole("textbox", { name: "Custom protocol name", exact: true })
    .fill("Weekly review");
  await page
    .getByRole("textbox", { name: "Custom protocol instructions", exact: true })
    .fill("Review the project budget.");
  await page
    .getByRole("checkbox", { name: "Goal complete (complete or incomplete)", exact: true })
    .check();
  await page.getByRole("button", { name: "Save draft", exact: true }).click();
  await expect(page.getByText("Tower saved.", { exact: true })).toBeVisible();
  await expect(page).toHaveURL((url) => url.pathname === unmatchedPath);
  await expect(
    page
      .locator(".owned-protocol-list")
      .getByRole("textbox", { name: "Name for Weekly review", exact: true }),
  ).toHaveValue("Weekly review");
  await expect(
    page.getByRole("link", { name: "Set up this tower yourself", exact: true }),
  ).toHaveCount(0);
  await page.reload();
  await expect(
    page
      .locator(".owned-protocol-list")
      .getByRole("textbox", { name: "Name for Weekly review", exact: true }),
  ).toHaveValue("Weekly review");
});

test("setup errors retain every answer and dated measurements survive reload", async ({
  page,
  request,
}) => {
  test.setTimeout(90_000);
  await requestAndConfirm(page, request, "setup-retest@example.test");
  await page.goto("/towers/new");
  await page
    .getByRole("textbox", { name: "What would you like to accomplish?", exact: true })
    .fill("Synthetic measurement goal");
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Your goal is saved. Choose your next step.", exact: true }),
  ).toBeVisible();
  const towerPath = new URL(page.url()).pathname;
  await page.getByRole("link", { name: "Set up this tower yourself", exact: true }).click();
  await page
    .getByRole("textbox", { name: "Goal (required)", exact: true })
    .fill("Synthetic measurement goal");
  await page.getByLabel("Custom protocol name", { exact: true }).fill("First practice");
  await page
    .getByLabel("Custom protocol instructions", { exact: true })
    .fill("Do the first practice.");
  await page.getByText("Add another custom protocol", { exact: true }).click();
  await page.getByLabel("Second custom protocol name", { exact: true }).fill("Second practice");
  await page
    .getByLabel("Second custom protocol instructions", { exact: true })
    .fill("Do the second practice.");
  await page.getByText("Add a custom measure", { exact: true }).click();
  await page.locator("#custom-metric-name-1").fill("Concentration");
  await page.getByRole("button", { name: "Save tower setup", exact: true }).click();
  await expect(page.locator(".setup-error-summary")).toContainText("Choose what to record");
  await expect(page.getByRole("textbox", { name: "Goal (required)", exact: true })).toHaveValue(
    "Synthetic measurement goal",
  );
  await expect(page.getByLabel("Custom protocol name", { exact: true })).toHaveValue(
    "First practice",
  );
  await expect(page.getByLabel("Second custom protocol instructions", { exact: true })).toHaveValue(
    "Do the second practice.",
  );
  await expect(page.locator("#custom-metric-name-1")).toHaveValue("Concentration");
  const preview = page.locator(".protocol-preview summary").first();
  await expect(preview).toBeVisible();
  {
    await preview.click();
    await expect(page.locator(".protocol-preview[open]")).toHaveCount(1);
    await preview.click();
    await expect(page.getByLabel("Custom protocol name", { exact: true })).toHaveValue(
      "First practice",
    );
  }
  await page.locator("#custom-metric-shape-1").selectOption("number");
  await page.locator("#custom-metric-unit-1").fill("units/mL");
  await page.getByRole("button", { name: "Add a custom measure" }).click();
  await page.locator("#custom-metric-name-2").fill("Observation");
  await page.locator("#custom-metric-kind-2").selectOption("ongoing");
  await page.locator("#custom-metric-shape-2").selectOption("text");
  await page.getByRole("button", { name: "Add a custom measure" }).click();
  await page.locator("#custom-metric-name-3").fill("Practice count");
  await page.locator("#custom-metric-kind-3").selectOption("proxy");
  await page.locator("#custom-metric-shape-3").selectOption("count");
  await page.getByRole("button", { name: "Save tower setup", exact: true }).click();
  await expect(page).toHaveURL((url) => url.pathname === towerPath);
  await page.reload();
  await expect(page.locator(".owned-protocol-list > li")).toHaveCount(2);
  const blocks = page.getByRole("region", { name: "Tower blocks", exact: true });
  await expect(blocks).toContainText("2 of 20 configured protocols");
  await expect(blocks.getByRole("heading", { name: "First practice", exact: true })).toBeVisible();
  await expect(page.getByText("This tower has no blocks yet.")).toHaveCount(0);
  await expect(page.getByRole("spinbutton", { name: "Practice count", exact: true })).toBeVisible();
  await page.getByLabel("Measurement date", { exact: true }).fill("2020-02-03");
  await page.getByRole("textbox", { name: "Concentration", exact: true }).fill("3.250000");
  await page
    .getByRole("textbox", { name: "Observation", exact: true })
    .fill("Synthetic observation");
  await page.getByRole("button", { name: "Save check-in", exact: true }).click();
  await expect(page.locator(".measurement-history")).toContainText("3.250000");
  await page.getByLabel("Measurement date", { exact: true }).fill("2020-02-04");
  await page.getByRole("textbox", { name: "Concentration", exact: true }).fill("0");
  await page
    .getByRole("textbox", { name: "Observation", exact: true })
    .fill("Synthetic observation");
  await page.getByRole("button", { name: "Save check-in", exact: true }).click();
  await expect(page.locator(".measurement-history")).toContainText("2020-02-04");
  await page.reload();
  await expect(page.locator(".measurement-history tbody tr")).toHaveCount(4);
  await expect(page.locator(".measurement-history")).toContainText("2020-02-03");
  await expect(page.locator(".measurement-history")).toContainText("3.250000");
  await expect(page.locator(".measurement-history")).toContainText("units/mL");
});

test("sign-in returns to the requested page when email opens in another browser context", async ({
  browser,
  page,
  request,
}) => {
  const context = await browser.newContext();
  const confirmationPage = await context.newPage();
  await requestAndConfirm(page, request, "tower-return@example.test", {
    destination: "/towers/new/detailed",
    confirmationPage,
  });
  await expect(
    confirmationPage.getByRole("textbox", { name: "Goal (required)", exact: true }),
  ).toBeVisible();
  await context.close();
});

test("two library and two custom protocols retain personalizations and measurements", async ({
  page,
  request,
}) => {
  await requestAndConfirm(page, request, "tower-personalization@example.test");
  await page.goto("/towers/new/detailed");
  await page
    .getByRole("textbox", { name: "Goal (required)", exact: true })
    .fill("Synthetic practice goal");
  await expect(page.getByRole("heading", { name: "Measurements", exact: true })).toBeVisible();
  const library = page.locator(".setup-choice-list > li");
  const firstProtocol = library.nth(0);
  const title = (await firstProtocol.locator("label").first().innerText()).trim();
  await firstProtocol.getByRole("checkbox").check();
  await firstProtocol
    .getByLabel(`My version of ${title} (optional)`, { exact: true })
    .fill("My original adaptation");
  await library.nth(1).getByRole("checkbox").check();
  await page.getByLabel("Custom protocol name", { exact: true }).fill("Personal practice");
  await page
    .getByLabel("Custom protocol instructions", { exact: true })
    .fill("Use the synthetic plan.");
  await expect(library.nth(2).getByRole("checkbox")).toBeEnabled();
  await page.getByRole("button", { name: "Add another custom protocol", exact: true }).click();
  await page.getByLabel("Second custom protocol name", { exact: true }).fill("Second practice");
  await page
    .getByLabel("Second custom protocol instructions", { exact: true })
    .fill("Use the second synthetic plan.");
  await expect(page.getByRole("button", { name: "Add another custom protocol" })).toBeEnabled();
  await page
    .getByRole("checkbox", { name: "Goal complete (complete or incomplete)", exact: true })
    .check();
  await page.getByRole("button", { name: "Add a custom measure" }).click();
  await page.locator("#custom-metric-name-1").fill("Value estimate");
  await page.locator("#custom-metric-kind-1").selectOption("ongoing");
  await page.locator("#custom-metric-shape-1").selectOption("text");
  await page.getByRole("checkbox", { name: "Percent successful (0–100%)", exact: true }).check();
  await page
    .getByLabel("Display name for Percent successful (optional)")
    .fill("Planned sessions done");
  await page.getByRole("checkbox", { name: "How it feels (1–5)", exact: true }).check();
  await page.getByRole("button", { name: "Create tower", exact: true }).click();
  const blocks = page.getByRole("region", { name: "Tower blocks", exact: true });
  await expect(blocks).toContainText("4 of 20 configured protocols");
  await page.reload();
  await expect(page.locator(".owned-protocol-list > li")).toHaveCount(4);
  await expect(blocks).toContainText("My original adaptation");
  await expect(blocks).toContainText(title);
  await expect(blocks).toContainText("Personal practice");
  await expect(blocks).toContainText("Second practice");
  await expect(page.getByRole("heading", { name: "This tower has no blocks yet." })).toHaveCount(0);
  for (const name of [title, "Personal practice", "Second practice"]) {
    await expect(
      page.getByRole("button", { name: `Save protocol: ${name}`, exact: true }),
    ).toHaveCount(1);
    await expect(
      page.getByRole("button", { name: `Remove protocol: ${name}`, exact: true }),
    ).toHaveCount(1);
  }
  const rating = page.getByRole("spinbutton", { name: "How it feels", exact: true });
  await expect(rating).toHaveAccessibleDescription("1–5 · Choose a whole number from 1 to 5.");
  const percent = page.getByRole("spinbutton", { name: "Planned sessions done", exact: true });
  await expect(percent).toHaveAccessibleDescription("0–100%");
  await percent.fill("101");
  await expect(percent).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByText("Enter a whole percentage from 0 to 100.")).toBeVisible();
  await page.getByRole("button", { name: "75%", exact: true }).click();
  await percent.press("ArrowDown");
  await expect(percent).toHaveValue("65");
  await page.getByRole("radio", { name: "Incomplete", exact: true }).check();
  const estimate = page.getByRole("spinbutton", { name: "Value estimate", exact: true });
  await estimate.fill("7250000");
  await percent.fill("8");
  await page.getByRole("button", { name: "Save check-in", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Check-in saved.", exact: true })).toBeVisible();
  await page
    .getByLabel("Display name for Planned sessions done", { exact: true })
    .fill("Sessions done");
  await page
    .getByRole("button", { name: "Save measure name: Planned sessions done", exact: true })
    .click();
  await expect(page.getByRole("spinbutton", { name: "Sessions done", exact: true })).toHaveValue(
    "8",
  );
  await expect(estimate).toHaveValue("7250000");
  await page
    .getByLabel(`My version of ${title} (optional)`, { exact: true })
    .fill("My updated adaptation");
  await page.getByRole("button", { name: `Save protocol: ${title}`, exact: true }).click();
  await expect(blocks).toContainText("My updated adaptation");
  await page.reload();
  await expect(blocks).toContainText("My updated adaptation");
});

test("a tower can start with twenty custom protocols and keep them after reload", async ({
  page,
  request,
}) => {
  await requestAndConfirm(page, request, "tower-capacity@example.test");
  await page.goto("/towers/new/detailed");
  await page
    .getByRole("textbox", { name: "Goal (required)", exact: true })
    .fill("Synthetic capacity goal");
  for (let slot = 1; slot <= 20; slot++) {
    if (slot > 1)
      await page.getByRole("button", { name: "Add another custom protocol", exact: true }).click();
    const suffix = slot === 1 ? "" : `-${slot}`;
    await page.locator(`#custom-protocol-name${suffix}`).fill(`Synthetic practice ${slot}`);
    await page.locator(`#custom-how-to${suffix}`).fill(`Follow synthetic instructions ${slot}.`);
  }
  await expect(page.getByRole("status").filter({ hasText: "20 of 20 selected" })).toBeVisible();
  await expect(page.locator(".setup-choice-list input[type=checkbox]").first()).toBeDisabled();
  await page
    .getByRole("checkbox", { name: "Goal complete (complete or incomplete)", exact: true })
    .check();
  await page.getByRole("checkbox", { name: "Subjective sleep quality (1–5)", exact: true }).check();
  await page.getByRole("button", { name: "Create tower", exact: true }).click();
  await expect(page).toHaveURL(/\/towers\/[0-9a-f-]{36}$/u);
  await page.reload();
  await expect(page.locator(".owned-protocol-list > li")).toHaveCount(20);
  const measurements = page.getByRole("group", { name: "Measurements", exact: true });
  await expect(measurements).toBeVisible();
  await expect(page.getByRole("group", { name: "Ongoing", exact: true })).toHaveCount(0);
  await expect(page.getByRole("group", { name: "Completion", exact: true })).toHaveCount(0);
  await expect(
    measurements.getByRole("spinbutton", { name: "Subjective sleep quality", exact: true }),
  ).toHaveAccessibleDescription(/1 = very poor.*5 = excellent/u);

  await expect(page.getByRole("region", { name: "Tower blocks", exact: true })).toContainText(
    "20 of 20 configured protocols",
  );
});

test("approved assistant discovers new Towers, saves a measurement once and loses access on revocation", async ({
  page,
  request,
}) => {
  test.setTimeout(120_000);
  await requestAndConfirm(page, request, "assistant-owner@example.test");
  await submitDetailedTower(page, "First synthetic system");
  const first = page.url();
  const definition = await request.get("/assistant-openapi.json");
  expect(definition.ok()).toBe(true);
  expect((await definition.json()).servers).toEqual([{ url: new URL(first).origin }]);
  await page.getByRole("link", { name: "Connect my assistant" }).click();
  await expect(page.getByRole("button", { name: "Claude", exact: true })).toBeVisible();
  const prior = page.getByRole("link", { name: "Revoke connection" });
  if (await prior.count()) {
    await prior.click();
    await page.getByRole("button", { name: "Confirm revocation" }).click();
    await expect(page.getByRole("status")).toHaveText("Connection revoked.");
  }
  await page.getByRole("button", { name: "Claude", exact: true }).click();
  await expect(page.getByLabel("Server address")).toHaveValue(new URL(first).origin + "/mcp");
  await page.getByRole("button", { name: "Connect an assistant for 30 days" }).click();
  const key = page.getByLabel("Connection key (shown once)");
  await expect(key).toBeVisible();
  const headers = { Authorization: "Bearer " + (await key.inputValue()) };
  await submitDetailedTower(page, "Second synthetic system");
  const id = new URL(page.url()).pathname.split("/").pop();
  const discovery = await request.post("/mcp", {
    headers,
    data: { jsonrpc: "2.0", id: 1, method: "tools/list" },
  });
  expect(discovery.status()).toBe(200);
  expect(
    (await discovery.json()).result.tools.map((tool: { name: string }) => tool.name),
  ).toContain("listDueReminders");
  const due = await request.get("/api/v1/reminders", { headers });
  expect(due.status()).toBe(200);
  expect(
    (await due.json()).reminders.some((item: { towerId: string }) => item.towerId === id),
  ).toBe(true);
  expect((await request.get("/api/v1/reminders")).status()).toBe(401);
  const listing = await request.get("/api/v1/assistant", { headers });
  expect(listing.status()).toBe(200);
  const list = await listing.json();
  expect(list.towers.map((t: { goal: string }) => t.goal)).toEqual(
    expect.arrayContaining(["First synthetic system", "Second synthetic system"]),
  );
  const endpoint = "/api/v1/assistant?towerId=" + id;
  const detail = await request.get(endpoint, { headers });
  expect(detail.status()).toBe(200);
  const snapshot = await detail.json();
  const data = {
    mode: "save",
    revision: snapshot.revision,
    requestId: crypto.randomUUID(),
    shape: "rating",
    label: "Practice quality",
  };
  const save = await request.post(endpoint, { headers, data: { ...data, shape: "scale_1_5" } });
  expect(save.status()).toBe(200);
  const receipt = await save.json();
  expect(receipt.state).toBe("approved");
  const replay = await request.post(endpoint, { headers, data });
  expect(await replay.json()).toEqual(receipt);
  await page.reload();
  await expect(page.getByRole("spinbutton", { name: "Practice quality", exact: true })).toHaveCount(
    1,
  );
  const updated = await (await request.get(endpoint, { headers })).json();
  expect(updated.measurements).toContainEqual(
    expect.objectContaining({ id: receipt.metricId, shape: "rating", scale: "1–5" }),
  );
  const me = await request.get("/api/v1/me", { headers });
  expect(me.status()).toBe(200);
  const owned = await request.get("/api/v1/towers/" + id, { headers });
  expect(owned.status()).toBe(200);
  expect((await owned.json()).name).toBe("Second synthetic system");
  const entries = "/api/v1/towers/" + id + "/entries";
  const entryHeaders = { ...headers, "Idempotency-Key": crypto.randomUUID() };
  const reading = { measurementId: receipt.metricId, timestamp: "2026-11-28T12:00:00Z", value: 4 };
  const logged = await request.post(entries, { headers: entryHeaders, data: reading });
  expect(logged.status()).toBe(201);
  const entry = await logged.json();
  expect(
    await (await request.post(entries, { headers: entryHeaders, data: reading })).json(),
  ).toEqual(entry);
  expect(
    (
      await request.post(entries, { headers: entryHeaders, data: { ...reading, value: 3 } })
    ).status(),
  ).toBe(409);
  const history = await request.get(entries, { headers });
  expect((await history.json()).items).toHaveLength(1);
  await page.reload();
  await expect(page.getByRole("row").filter({ hasText: "Practice quality" })).toContainText("4");
  const draft = await request.post(endpoint, {
    headers,
    data: {
      ...data,
      requestId: crypto.randomUUID(),
      revision: updated.revision,
      mode: "propose",
      label: "Session quality",
    },
  });
  expect((await draft.json()).state).toBe("pending");
  await page.goto("/account/assistant");
  await page.getByRole("button", { name: "Approve Session quality" }).click();
  await expect(page.getByRole("status")).toHaveText("Review saved.");
  await page.getByRole("link", { name: "Revoke connection" }).click();
  await expect(page.getByRole("heading", { name: "Revoke this connection?" })).toBeVisible();
  await page.getByRole("link", { name: "Cancel" }).click();
  await expect(page.getByRole("button", { name: "Confirm revocation" })).toHaveCount(0);
  expect((await request.get(endpoint, { headers })).status()).toBe(200);
  await page.getByRole("link", { name: "Revoke connection" }).click();
  await page.getByRole("button", { name: "Confirm revocation" }).click();
  await expect(page.getByRole("status")).toHaveText("Connection revoked.");
  expect((await request.get(endpoint, { headers })).status()).toBe(401);
  await page.goto(first);
  await expect(page.getByRole("spinbutton", { name: "Practice quality", exact: true })).toHaveCount(
    0,
  );
});

test("a featured tower survives sign-in and saves its editable stack", async ({
  page,
  request,
}) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Remember people’s names" }).click();
  const link = page.getByRole("link", { name: "Use this plan" });
  const destination = await link.getAttribute("href");
  expect(destination).toBe("/towers/new/detailed?featured=remember-names");
  if (!destination) throw new Error("Missing featured setup link");
  await requestAndConfirm(page, request, "featured-example@example.test", { destination });
  await expect(page.getByLabel("Goal (required)", { exact: true })).toHaveValue(
    "Remember names after one introduction",
  );
  await expect(page.getByLabel("Second custom protocol name", { exact: true })).toHaveValue(
    "Practice recall",
  );
  await page
    .getByLabel("Goal (required)", { exact: true })
    .fill("Recall names at our next meeting");
  await page.getByRole("button", { name: "Create tower", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Recall names at our next meeting",
  );
  await expect(page.locator(".owned-protocol-list > li")).toHaveCount(2);
  await expect(
    page.getByRole("spinbutton", { name: "New names recalled the next day (%)", exact: true }),
  ).toBeVisible();
});

test("a custom goal survives sign-in and an open check-in is offered only until recorded", async ({
  page,
  request,
}) => {
  const goal = "Improve my sleep routine";
  await page.goto("/");
  await page.locator("summary").filter({ hasText: "Create my own goal" }).click();
  await page.getByLabel("What’s your goal?").fill(goal);
  await page.getByRole("button", { name: "Continue with my goal" }).click();
  await expect(page).toHaveURL(/sign-in\?next=%2Ftowers%2Fnew$/u);
  const draft = (await page.context().cookies()).find(
    (cookie) => cookie.name === "pt-goal-pending",
  );
  expect(draft).toMatchObject({ path: "/auth/confirm", httpOnly: true, sameSite: "Lax" });
  await requestAndConfirm(page, request, "home-check-in@example.test", {
    destination: "/towers/new",
  });
  await expect(page.locator('input[name="intent"]')).toHaveValue(goal);
  await page.getByRole("button", { name: "Save my goal" }).click();
  await expect(page).toHaveURL(/\/towers\/[a-f0-9-]+$/u);
  expect(
    (await page.context().cookies()).some((cookie) => cookie.name.startsWith("pt-goal-")),
  ).toBe(false);
  const path = new URL(page.url()).pathname;
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Your next check-in");
  await expect(page.getByRole("link", { name: "Check in", exact: true })).toHaveAttribute(
    "href",
    path + "#starter-outcome",
  );
  await page.getByRole("link", { name: "Check in", exact: true }).click();
  await page.getByRole("button", { name: "Save outcome", exact: true }).click();
  await expect(page.getByText("Outcome for this week was saved.")).toBeVisible();
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "What would you like to improve?",
  );
});

test("the owner publishes a reviewed stack and can withdraw its public page", async ({
  page,
  request,
  browser,
}) => {
  await requestAndConfirm(page, request, "public-stack@example.test", {
    destination: "/towers/new/detailed?featured=remember-names",
  });
  await page.getByLabel("Tower group").selectOption("relationships");
  await page.getByRole("button", { name: "Create tower", exact: true }).click();
  const panel = page.getByRole("region", { name: "Group and visibility" });
  await panel.getByText("Review for publication").click();
  await panel.getByRole("button", { name: "Publish tower", exact: true }).click();
  const url = await panel.getByRole("link", { name: "Open public tower" }).getAttribute("href");
  if (!url) throw new Error("Missing public URL");
  const visitor = await browser.newPage();
  await visitor.goto("/explore?group=relationships");
  await visitor.getByRole("link", { name: /Remember names after one introduction/u }).click();
  await expect(visitor.getByRole("heading", { level: 1 })).toHaveText(
    "Remember names after one introduction",
  );
  await expect(panel.getByRole("button", { name: "Update Tower" })).toBeVisible();
  await expect(
    panel.getByText("You can edit the entire plan until another person adopts it."),
  ).toBeVisible();
  await requestAndConfirm(visitor, request, "tower-adopter@example.test");
  await visitor.goto(url);
  await visitor.getByRole("button", { name: "Adopt this tower" }).click();
  await expect(visitor).toHaveURL(/\/towers\/[a-f0-9-]+$/u);
  await page.reload();
  await expect(panel.getByText(/Someone has adopted this tower/u)).toBeVisible();
  await panel.getByRole("button", { name: "Make private" }).click();
  await expect(panel.getByText("Only you can see this tower.")).toBeVisible();
  expect((await visitor.goto(url))?.status()).toBe(404);
  await visitor.close();
});
