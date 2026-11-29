import { createClient } from "@supabase/supabase-js";
import type { Database } from "@protostack/database";
import { getSupabaseConnection } from "@/lib/supabase/server";
const headers = { "Cache-Control": "private, no-store", Vary: "Authorization" };
export async function GET(request: Request) {
  const credential = /^Bearer (pta_[a-f0-9]{64})$/.exec(
    request.headers.get("authorization") ?? "",
  )?.[1];
  const fail = (code: string, status: number) =>
    Response.json({ error: { code } }, { status, headers });
  if (!credential) return fail("invalid_connection", 401);
  const config = getSupabaseConnection();
  if (!config) return fail("service_unavailable", 503);
  const db = createClient<Database>(config.url, config.anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await db.rpc("assistant_due_reminders", { credential });
  if (error)
    return error.code === "42501"
      ? fail("invalid_connection", 401)
      : fail("service_unavailable", 503);
  if (!data || typeof data !== "object" || Array.isArray(data) || !Array.isArray(data["reminders"]))
    return fail("invalid_service_response", 502);
  return Response.json(data, { headers });
}
