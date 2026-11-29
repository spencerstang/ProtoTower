import { anonymousDatabase, readSmallBody, oauthHeaders } from "@/lib/oauth";
export async function POST(request: Request) {
  const fail = (code: string, status: number) =>
    Response.json({ error: { code } }, { status, headers: oauthHeaders });
  const credential = /^Bearer (pta_[a-f0-9]{64})$/.exec(
    request.headers.get("authorization") ?? "",
  )?.[1];
  if (!credential) return fail("invalid_connection", 401);
  const key = request.headers.get("Idempotency-Key");
  if (!key || key.length > 128) return fail("invalid_idempotency_key", 400);
  let id: unknown;
  try {
    const b: unknown = JSON.parse((await readSmallBody(request, 320)) ?? "");
    if (b && typeof b === "object" && "id" in b) id = b.id;
  } catch {
    return fail("invalid_reminder", 400);
  }
  if (typeof id !== "string") return fail("invalid_reminder", 400);
  const m = /^([\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12})\/(\d{4}-\d{2}-\d{2})$/i.exec(id);
  if (!m?.[1] || !m[2] || key !== id) return fail("invalid_reminder", 400);
  const db = anonymousDatabase();
  if (!db) return fail("service_unavailable", 503);
  const r = await db.rpc("ack_agent_reminder", { credential, tid: m[1], period_date: m[2] });
  if (r.error)
    return r.error.code === "42501"
      ? fail("invalid_connection", 401)
      : r.error.code?.startsWith("22")
        ? fail("invalid_reminder", 400)
        : fail("service_unavailable", 503);
  return r.data === true
    ? Response.json({ id, acknowledged: true }, { headers: oauthHeaders })
    : fail("not_due", 404);
}
