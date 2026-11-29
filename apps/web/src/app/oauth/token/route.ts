import { issuer, anonymousDatabase, oauthHeaders, readSmallBody } from "@/lib/oauth";
import { tokenReceipt } from "@protostack/authorization";
export async function POST(request: Request) {
  const fail = (error: string, status = 400) =>
    Response.json({ error }, { status, headers: oauthHeaders });
  if (!request.headers.get("content-type")?.startsWith("application/x-www-form-urlencoded"))
    return fail("invalid_request");
  const raw = await readSmallBody(request, 8192);
  if (!raw) return fail("invalid_request");
  const p = new URLSearchParams(raw);
  if ([...p.keys()].some((k) => p.getAll(k).length !== 1)) return fail("invalid_request");
  let client = p.get("client_id"),
    secret = p.get("client_secret");
  const header = request.headers.get("authorization");
  if (header) {
    if (!header.startsWith("Basic ") || secret !== null) return fail("invalid_client", 401);
    try {
      const decoded = atob(header.slice(6)),
        i = decoded.indexOf(":");
      if (i < 1) throw Error();
      const id = decodeURIComponent(decoded.slice(0, i));
      if (client && client !== id) throw Error();
      client = id;
      secret = decodeURIComponent(decoded.slice(i + 1));
    } catch {
      return fail("invalid_client", 401);
    }
  }
  if (!client || !/^[-\da-f]{36}$/i.test(client)) return fail("invalid_client", 401);
  const base = issuer(),
    db = anonymousDatabase();
  if (!db || !base) return fail("temporarily_unavailable", 503);
  const audience = base + "/mcp";
  if (p.has("resource") && p.get("resource") !== audience) return fail("invalid_target");
  const kind = p.get("grant_type");
  if (kind !== "authorization_code" && kind !== "refresh_token")
    return fail("unsupported_grant_type");
  if (kind === "refresh_token" && p.has("scope")) return fail("invalid_scope");
  const token = p.get(kind === "refresh_token" ? "refresh_token" : "code");
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return fail("invalid_grant");
  const { data, error } = await db.rpc("oauth_exchange", {
    client,
    secret,
    kind,
    token,
    callback: p.get("redirect_uri"),
    verifier: p.get("code_verifier"),
    audience,
  });
  if (error) return fail("temporarily_unavailable", 503);
  if (data && typeof data === "object" && !Array.isArray(data) && typeof data["error"] === "string")
    return fail(data["error"], data["error"] === "invalid_client" ? 401 : 400);
  const r = tokenReceipt.safeParse(data);
  return r.success ? Response.json(r.data, { headers: oauthHeaders }) : fail("server_error", 500);
}
