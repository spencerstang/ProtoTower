import { expect, test } from "@playwright/test";

test("a new visitor picks a goal and sees the plan before sign-in", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("link", { name: "Service health" })).toHaveCount(0);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "What would you like to improve?",
  );
  await expect(page.getByRole("link", { name: "Sign in" })).toBeVisible();
  await page.getByRole("link", { name: "Remember people’s names" }).click();
  await expect(page.getByRole("heading", { name: "Two things to try" })).toBeVisible();
  await expect(page.locator("main ol li")).toHaveCount(2);
  await expect(page.getByText(/next day, record the percentage/i)).toBeVisible();
  await page.getByText("Evidence behind this plan").click();
  await expect(page.locator("details a").last()).toHaveAttribute("href", /^https:/u);
  await page.getByRole("link", { name: "Use this plan" }).click();
  await expect(page).toHaveURL(/sign-in/u);
  expect(new URL(page.url()).searchParams.get("next")).toBe(
    "/towers/new/detailed?featured=remember-names",
  );
});

test("mobile visitors can enter a custom goal and browse all goals", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto("/");
  await expect(page.getByRole("link", { name: "Service health" })).toHaveCount(0);
  await page.locator("summary").filter({ hasText: "Create my own goal" }).click();
  await expect(page.getByLabel("What’s your goal?")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.getByRole("link", { name: "Browse more goals" }).click();
  await expect(page.getByRole("heading", { name: "Choose a goal" })).toBeVisible();
  await expect(
    page.getByRole("link", { name: /Remember names after one introduction/ }),
  ).toBeVisible();
});

test("privacy and deletion routes disclose the open-beta data lifecycle", async ({ page }) => {
  await page.goto("/privacy");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Your privacy on ProtoTower.");
  await expect(page.getByText("seven calendar days")).toBeVisible();
  await expect(page.getByText(/does not sell personal data/u)).toBeVisible();

  await page.getByRole("link", { name: "account deletion process" }).click();
  await expect(page).toHaveURL(/\/account-deletion$/u);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Request complete account deletion.",
  );
  await expect(page.getByText(/Deleting the authentication account cascades/u)).toBeVisible();
});

test("catalog lists only the latest synthetic published protocols", async ({ page }) => {
  await page.goto("/protocols");

  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Choose protocols for your goal.",
  );
  await expect(page.getByRole("article")).toHaveCount(3);
  await expect(page.getByText("Morning outdoor cue")).toBeVisible();
  await expect(page.getByText("Version 2")).toBeVisible();
  await expect(page.getByText("Unpublished evening revision")).toHaveCount(0);
  await expect(page.getByText("Retired synthetic routine")).toHaveCount(0);
});

test("catalog navigation opens an immutable protocol detail", async ({ page }) => {
  await page.goto("/protocols");
  await page.getByRole("link", { name: "Open Morning outdoor cue" }).click();

  await expect(page).toHaveURL(/\/protocols\/morning-light-routine$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Morning outdoor cue");
  await expect(page.getByText("Published building block · Version 2")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Cautions" })).toBeVisible();
  await expect(page.getByText("General educational information")).toBeVisible();
});

test("catalog distinguishes unavailable and not-found records", async ({ page }) => {
  await page.goto("/protocols/catalog-unavailable");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "This protocol could not be loaded",
  );

  await page.goto("/protocols/unknown-synthetic-routine");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Page not found");
  await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute("content", /noindex/);
});

test("health endpoint returns a non-sensitive response", async ({ request }) => {
  const response = await request.get("/api/health");
  expect(response.ok()).toBe(true);
  const body: unknown = await response.json();
  expect(body).toMatchObject({ status: "ok" });
  expect(JSON.stringify(body)).not.toContain("gitSha");
});

test("the featured plan action clears the evidence disclosure", async ({ page }) => {
  for (const width of [375, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/goals/featured/weight-goal");
    const button = await page.getByRole("link", { name: "Use this plan" }).boundingBox();
    const evidence = await page.getByText("Evidence behind this plan").boundingBox();
    expect(button).toBeTruthy();
    expect(evidence).toBeTruthy();
    if (button && evidence)
      expect(evidence.y - button.y - button.height).toBeGreaterThanOrEqual(12);
  }
});

test("visitors can read the charter from the footer on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto("/");
  await page.getByRole("link", { name: "Our Approach" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("How we learn what works");
  await expect(page.getByRole("table")).toHaveCount(2);
  await page.getByRole("link", { name: "Future experiments" }).click();
  await expect(page).toHaveURL(/our-approach#experiments$/u);
  await expect(
    page.getByText("Those experiments are a future goal.", { exact: false }),
  ).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test("the homepage advertises public, decodable tower icons", async ({ page, request }) => {
  await page.goto("/");
  for (const [rel, href, size] of [
    ["icon", "/favicon.png", 96],
    ["icon", "/favicon.svg", 96],
    ["apple-touch-icon", "/apple-touch-icon.png", 180],
  ] as const) {
    const link = page.locator(`head link[rel="${rel}"][href="${href}"]`);
    await expect(link).toHaveAttribute("sizes", href.endsWith(".svg") ? "any" : `${size}x${size}`);
    const dimensions = await page.evaluate(async (url) => {
      const icon = new Image();
      icon.src = url;
      await icon.decode();
      return [icon.naturalWidth, icon.naturalHeight];
    }, href);
    expect(dimensions).toEqual([size, size]);
  }

  const fallback = await request.get("/favicon.ico");
  expect(fallback.status()).toBe(200);
  expect(fallback.headers()["content-type"]).toMatch(/^image\/(x-icon|vnd.microsoft.icon)/u);
});
