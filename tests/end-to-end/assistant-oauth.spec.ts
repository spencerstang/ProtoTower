import { createHash, randomBytes } from "node:crypto";
import { expect, test } from "@playwright/test";
import { requestAndConfirm } from "../support/auth";
test("an assistant signs in with consent, refreshes, and loses access when disconnected", async ({
  page,
  request,
}) => {
  test.setTimeout(90000);
  await requestAndConfirm(page, request, "oauth-owner@example.test");
  await page.goto("/account/assistant");
  await page.getByText("Connect using OAuth sign-in", { exact: true }).click();
  const callback = "https://client.example.test/oauth/callback";
  await page.getByLabel("Assistant name", { exact: true }).fill("Synthetic assistant");
  await page.getByLabel("Callback URL from your assistant").fill(callback);
  await page.getByLabel("My assistant has a private client secret field").uncheck();
  await page.getByRole("button", { name: "Create OAuth client" }).click();
  const client = await page.getByLabel("Client ID", { exact: true }).inputValue(),
    base = new URL(page.url()).origin;
  const verifier = randomBytes(48).toString("base64url"),
    resource = base + "/mcp";
  const params = new URLSearchParams({
    client_id: client,
    redirect_uri: callback,
    scope: "read write",
    state: "synthetic-state",
    resource,
    response_type: "code",
    code_challenge_method: "S256",
    code_challenge: createHash("sha256").update(verifier).digest("base64url"),
  });
  await page.route(callback + "**", (route) => route.fulfill({ body: "Synthetic receiver" }));
  await page.goto("/oauth/authorize?" + params);
  await page.getByRole("checkbox", { name: "Create and edit records" }).uncheck();
  await page.getByRole("button", { name: "Allow connection" }).click();
  await page.waitForURL(callback + "**");
  const returned = new URL(page.url());
  expect(returned.searchParams.get("state")).toBe("synthetic-state");
  const form = {
    client_id: client,
    resource,
    redirect_uri: callback,
    code_verifier: verifier,
    grant_type: "authorization_code",
    code: returned.searchParams.get("code")!,
  };
  const exchanged = await request.post("/oauth/token", { form });
  expect(exchanged.status()).toBe(200);
  const tokens = await exchanged.json();
  expect(tokens.scope).toBe("read");
  const fresh = await request.post("/oauth/token", {
    form: {
      client_id: client,
      resource,
      grant_type: "refresh_token",
      refresh_token: tokens.refresh_token,
    },
  });
  expect(fresh.status()).toBe(200);
  const active = await fresh.json();
  const call = () =>
    request.post("/mcp", {
      headers: { Authorization: "Bearer " + active.access_token },
      data: { jsonrpc: "2.0", id: 1, method: "tools/list" },
    });
  expect((await call()).status()).toBe(200);
  await page.goto("/account/assistant");
  const connection = page
    .locator("form")
    .filter({ has: page.getByText("Client ID " + client, { exact: true }) });
  await connection.getByText("Synthetic assistant · Connected", { exact: true }).click();
  await connection
    .getByRole("button", { name: "Revoke Synthetic assistant and remove client" })
    .click();
  await expect(connection).toHaveCount(0);
  expect((await call()).status()).toBe(401);
});
