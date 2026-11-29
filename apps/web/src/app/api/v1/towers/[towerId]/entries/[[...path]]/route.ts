import type { Database, Json } from "@protostack/database";
import { createClient } from "@supabase/supabase-js";
import { getSupabaseConnection } from "@/lib/supabase/server";
type Context = { params: Promise<{ towerId: string; path?: string[] }> };
const uuid = /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i;
async function handle(request: Request, context: Context) {
  const headers = new Headers({ "Cache-Control": "private, no-store", Vary: "Authorization" });
  const fail = (code: string, status: number) =>
    Response.json({ error: { code } }, { status, headers });
  const credential = /^Bearer (pta_[a-f0-9]{64})$/.exec(
    request.headers.get("authorization") ?? "",
  )?.[1];
  if (!credential) return fail("invalid_connection", 401);
  const { towerId, path = [] } = await context.params;
  if (!uuid.test(towerId) || path.length > 1) return fail("unknown_route", 404);
  const child = path[0],
    method = request.method;
  const operation =
    method === "GET" && !child
      ? "list"
      : method === "POST" && !child
        ? "create"
        : method === "POST" && child === "bulk"
          ? "bulk"
          : child && uuid.test(child) && method === "PATCH"
            ? "edit"
            : child && uuid.test(child) && method === "DELETE"
              ? "delete"
              : null;
  if (!operation) return fail("unknown_route", 404);
  const params = new URL(request.url).searchParams;
  let input: Record<string, Json> = {};
  const key = request.headers.get("Idempotency-Key");
  if (method === "POST" && (!key || key.length > 128)) return fail("invalid_idempotency_key", 400);
  if (method === "POST" || method === "PATCH") {
    if (!request.headers.get("content-type")?.includes("application/json"))
      return fail("expected_json", 415);
    const reader = request.body?.getReader();
    if (!reader) return fail("invalid_json", 400);
    const decoder = new TextDecoder();
    let size = 0;
    let body = "";
    try {
      for (;;) {
        const chunk = await reader.read();
        if (chunk.done) break;
        size += chunk.value.length;
        if (size > 65536) {
          await reader.cancel();
          return fail("payload_too_large", 413);
        }
        body += decoder.decode(chunk.value, { stream: true });
      }
      const parsed: unknown = JSON.parse(body + decoder.decode());
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed))
        return fail("invalid_entry", 400);
      input = JSON.parse(body);
    } catch {
      return fail("invalid_json", 400);
    }
  }
  if (operation === "list") input = Object.fromEntries(params);
  if (operation === "delete") input = { confirm: params.get("confirm") === "true" };
  if (child && child !== "bulk") input["id"] = child;
  const config = getSupabaseConnection();
  if (!config) return fail("service_unavailable", 503);
  const db = createClient<Database>(config.url, config.anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await db.rpc("assistant_entries", {
    tid: towerId,
    credential,
    operation,
    input,
    ...(key ? { request_key: key } : {}),
  });
  if (error) {
    const mapping: Readonly<Record<string, readonly [string, number]>> = {
      "42501": ["invalid_connection", 401],
      PT403: ["insufficient_scope", 403],
      P0002: ["not_found", 404],
      "40001": ["idempotency_conflict", 409],
    };
    const mapped = mapping[error.code];
    if (mapped) return fail(...mapped);
    return /^(22|23)/.test(error.code ?? "")
      ? fail("invalid_entry", 400)
      : fail("service_unavailable", 503);
  }
  if (
    !data ||
    typeof data !== "object" ||
    Array.isArray(data) ||
    typeof data["remaining"] !== "number" ||
    typeof data["reset"] !== "number"
  )
    return fail("invalid_service_response", 502);
  headers.set("RateLimit-Limit", "60");
  headers.set("RateLimit-Remaining", String(data["remaining"]));
  headers.set("RateLimit-Reset", String(data["reset"]));
  if (data["conflict"] === true) return fail("idempotency_conflict", 409);
  if (data["limited"]) return fail("rate_limited", 429);
  return Response.json(data["data"], { headers, status: method === "POST" ? 201 : 200 });
}
export { handle as GET, handle as POST, handle as PATCH, handle as DELETE };
