import { describe, it, expect } from "vitest";
import { authorizationRequest, redirectUri } from "./oauth";
const resource = "https://example.test/mcp";
const flow = new URLSearchParams({
  client_id: "00000000-0000-4000-8000-000000000001",
  redirect_uri: "https://client.example.test/callback",
  response_type: "code",
  code_challenge: "a".repeat(43),
  code_challenge_method: "S256",
  resource,
  scope: "read write",
});
describe("assistant consent", () => {
  it("supports exact HTTPS and loopback callbacks", () => {
    expect(redirectUri.safeParse("http://127.0.0.1:4321/cb").success).toBe(true);
    for (const uri of [
      "http://client.example.test",
      "https://a@b.test",
      "https://client.example.test/cb#x",
    ])
      expect(redirectUri.safeParse(uri).success).toBe(false);
  });
  it("requires PKCE, a known scope and the local resource", () => {
    expect(authorizationRequest(flow, resource)?.scopes).toEqual(["read", "write"]);
    for (const [key, value] of [
      ["resource", "https://elsewhere.test/mcp"],
      ["scope", "admin"],
      ["code_challenge_method", "plain"],
    ] as const) {
      const params = new URLSearchParams(flow);
      params.set(key, value);
      expect(authorizationRequest(params, resource)).toBe(null);
    }
  });
});
