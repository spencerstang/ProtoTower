import { expect, test } from "@playwright/test";

test("private wearable pilot and callback deny anonymous access without caching", async ({
  request,
}) => {
  for (const path of ["/account/whoop", "/account/whoop/callback?state=unknown&code=synthetic"]) {
    const response = await request.get(path, { maxRedirects: 0 });
    expect(response.status()).toBe(404);
    expect(response.headers()["cache-control"]).toContain("no-store");
    expect(response.headers()["referrer-policy"]).toBe("no-referrer");
    expect(response.headers()["location"]).toBeUndefined();
    expect(await response.text()).not.toContain("client_secret");
  }
});
