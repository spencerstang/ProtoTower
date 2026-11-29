import { expect, test } from "@playwright/test";
import { requestAndConfirm } from "../support/auth";
import { submitDetailedTower } from "../support/towers";

test("baseline security headers use per-response script nonces", async ({ request }) => {
  const policies: string[] = [];
  for (const path of [
    "/",
    "/protocols",
    "/protocols/morning-light-routine",
    "/privacy",
    "/account-deletion",
    "/sign-in",
  ]) {
    const response = await request.get(path);
    expect(response.headers()["x-content-type-options"]).toBe("nosniff");
    expect(response.headers()["x-frame-options"]).toBe("DENY");
    const policy = response.headers()["content-security-policy"] ?? "";
    expect(policy).toContain("frame-ancestors 'none'");
    expect(policy).toMatch(/script-src [^;]*'nonce-[^']+'/u);
    policies.push(policy);
  }
  expect(new Set(policies).size).toBe(policies.length);
});

test("rendered framework scripts carry the response nonce", async ({ page }) => {
  const response = await page.goto("/");
  const policy = response?.headers()["content-security-policy"] ?? "";
  const expectedNonce = policy.match(/'nonce-([^']+)'/u)?.[1];
  expect(expectedNonce).toBeTruthy();
  const scriptNonces = await page
    .locator("script")
    .evaluateAll((scripts) => scripts.map((script) => script.nonce));
  expect(scriptNonces.length).toBeGreaterThan(0);
  expect(scriptNonces.every((nonce) => nonce === expectedNonce)).toBe(true);
});

test("auth intake is private, scanner-safe, and stages only a pre-auth cookie", async ({
  request,
}) => {
  const response = await request.get(`/auth/intake?token_hash=${"a".repeat(64)}&type=email`, {
    maxRedirects: 0,
  });
  expect(response.status()).toBe(303);
  expect(response.headers()["location"]).toBe("http://127.0.0.1:3000/auth/confirm");
  expect(response.headers()["cache-control"]).toContain("private");
  expect(response.headers()["cache-control"]).toContain("no-store");
  const cookie = response.headers()["set-cookie"] ?? "";
  expect(cookie).toContain("protostack-auth-intake=");
  expect(cookie).toContain("HttpOnly");
  expect(cookie).toContain("SameSite=lax");
  expect(cookie).not.toMatch(/access_token|refresh_token/u);
});

test("a sign-in link from webmail reaches confirmation without signing in", async ({
  page,
  baseURL,
}) => {
  const appOrigin = new URL(baseURL ?? "http://127.0.0.1:3000").origin;
  const webmail = new URL(appOrigin);
  webmail.hostname = "localhost";
  const intake = new URL("/auth/intake", appOrigin);
  intake.searchParams.set("token_hash", "a".repeat(64));
  intake.searchParams.set("type", "email");

  await page.route(webmail.href, (route) =>
    route.fulfill({
      contentType: "text/html",
      body: `<a href="${intake.href.replaceAll("&", "&amp;")}">Open sign-in link</a>`,
    }),
  );

  await page.goto(webmail.href);
  await page.getByRole("link", { name: "Open sign-in link" }).click();
  await expect(page).toHaveURL(`${appOrigin}/auth/confirm`);
  await expect(page.getByRole("button", { name: "Confirm sign-in" })).toBeVisible();
  expect((await page.context().cookies()).some(({ name }) => name.includes("auth-token"))).toBe(
    false,
  );
});

test("protected routes are private and fail closed for anonymous requests", async ({ request }) => {
  const response = await request.get("/towers", { maxRedirects: 0 });
  expect(response.status()).toBeGreaterThanOrEqual(300);
  expect(response.status()).toBeLessThan(400);
  expect(response.headers()["location"]).toContain("/sign-in");
  const deepLink = await request.get("/towers/new/detailed", { maxRedirects: 0 });
  const destination = new URL(deepLink.headers()["location"] ?? "", "http://127.0.0.1:3000");
  expect(destination.pathname).toBe("/sign-in");
  expect(destination.searchParams.get("next")).toBe("/towers/new/detailed");
  expect(response.headers()["cache-control"]).toContain("private");
  expect(response.headers()["cache-control"]).toContain("no-store");
});

test("local build diagnostics expose metadata only", async ({ request }) => {
  const response = await request.get("/api/admin/build-info");
  expect(response.status()).toBe(200);
  expect(response.headers()["cache-control"]).toBe("no-store");

  const body: unknown = await response.json();
  expect(body).toMatchObject({ environment: "local" });
  expect(JSON.stringify(body)).not.toMatch(/password|secret|token|supabase|authorization/i);
});

test("catalog responses do not expose provider configuration or unpublished content", async ({
  request,
}) => {
  const response = await request.get("/protocols");
  expect(response.ok()).toBe(true);
  const body = await response.text();

  expect(body).not.toMatch(/synthetic-playwright-anon-key|supabase\.co|authorization/i);
  expect(body).not.toContain("Unpublished evening revision");
  expect(body).not.toContain("Retired synthetic routine");
});

test("authenticated practice responses are private and cannot replay into an anonymous browser", async ({
  browser,
  page,
  request,
}) => {
  await requestAndConfirm(page, request, "practice-security@example.test");
  await submitDetailedTower(page, "Synthetic private cache check");
  await page.getByRole("button", { name: "Add to Synthetic private cache check" }).first().click();
  await page.getByRole("button", { name: /Record .* as practiced/u }).click();
  const towerPath = new URL(page.url()).pathname;
  const privateDate = await page.locator(".practice-history-list time").getAttribute("datetime");
  expect(privateDate).toBeTruthy();

  const authenticatedResponse = await page.goto(towerPath);
  expect(authenticatedResponse?.headers()["cache-control"]).toContain("private");
  expect(authenticatedResponse?.headers()["cache-control"]).toContain("no-store");

  const anonymousContext = await browser.newContext();
  const anonymousPage = await anonymousContext.newPage();
  const anonymousResponse = await anonymousPage.goto(towerPath);
  expect(anonymousResponse?.url()).toContain("/sign-in");
  const anonymousBody = await anonymousPage.content();
  expect(anonymousBody).not.toContain("Recorded practice");
  expect(anonymousBody).not.toContain(privateDate ?? "unreachable-private-date");
  await anonymousContext.close();
});
