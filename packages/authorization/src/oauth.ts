import { z } from "zod";
export const assistantScopes = ["read", "write", "delete", "share"] as const;
export const redirectUri = z
  .string()
  .min(1)
  .max(1024)
  .refine((value) => {
    try {
      const u = new URL(value);
      return (
        !u.username &&
        !u.password &&
        !u.hash &&
        !/[\\\s#]/.test(value) &&
        (u.protocol === "https:" ||
          (u.protocol === "http:" && ["127.0.0.1", "localhost", "[::1]"].includes(u.hostname)))
      );
    } catch {
      return false;
    }
  });
export const oauthClient = z.object({
  id: z.uuid(),
  name: z.string(),
  redirectUri,
  connected: z.boolean(),
});
export const clientReceipt = z.object({
  client_id: z.uuid(),
  client_secret: z.string().nullable(),
});
export const tokenReceipt = z.object({
  access_token: z.string().regex(/^pta_[a-f0-9]{64}$/),
  refresh_token: z.string().regex(/^[a-f0-9]{64}$/),
  scope: z.string(),
  token_type: z.literal("Bearer"),
  expires_in: z.number().int().nonnegative(),
});
export const oauthFlow = z.object({
  client: z.uuid(),
  callback: redirectUri,
  challenge: z.string().regex(/^[a-zA-Z0-9_-]{43}$/),
  scopes: z
    .array(z.enum(assistantScopes))
    .min(1)
    .max(4)
    .refine((v) => v.includes("read")),
  state: z.string().max(512),
  resource: z.string().url(),
});
export function authorizationRequest(params: URLSearchParams, resource: string) {
  if (
    [...params.keys()].some((k) => params.getAll(k).length > 1) ||
    params.get("response_type") !== "code" ||
    params.get("code_challenge_method") !== "S256" ||
    (params.has("resource") && params.get("resource") !== resource)
  )
    return null;
  const result = oauthFlow.safeParse({
    client: params.get("client_id"),
    callback: params.get("redirect_uri"),
    challenge: params.get("code_challenge"),
    state: params.get("state") ?? "",
    scopes: [...new Set((params.get("scope") ?? "read").split(" "))],
    resource,
  });
  return result.success ? result.data : null;
}
