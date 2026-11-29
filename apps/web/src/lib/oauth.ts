import { createClient } from "@supabase/supabase-js";
import type { Database } from "@protostack/database";
import { getSupabaseConnection } from "./supabase/server";
import { getServerEnvironment } from "./runtime";
import { assistantScopes, oauthFlow } from "@protostack/authorization";
import { cookies } from "next/headers";

export const oauthHeaders = { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" };
export function issuer() {
  const url = getServerEnvironment().PUBLIC_APP_URL;
  return url ? new URL(url).origin : null;
}
export function anonymousDatabase() {
  const config = getSupabaseConnection();
  return config
    ? createClient<Database>(config.url, config.anonKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      })
    : null;
}
export function resourceMetadata() {
  const base = issuer();
  return base
    ? Response.json({
        resource: base + "/mcp",
        authorization_servers: [base],
        scopes_supported: assistantScopes,
        bearer_methods_supported: ["header"],
      })
    : new Response(null, { status: 503 });
}
export const flowCookie = "pt-oauth-request";
export async function readFlow() {
  const raw = (await cookies()).get(flowCookie)?.value;
  if (!raw) return null;
  try {
    const r = oauthFlow.safeParse(JSON.parse(raw));
    return r.success && r.data.resource === issuer() + "/mcp" ? r.data : null;
  } catch {
    return null;
  }
}
export async function readSmallBody(request: Request | Response, limit: number) {
  const reader = request.body?.getReader();
  if (!reader) return null;
  const chunks: number[] = [];
  try {
    for (;;) {
      const part = await reader.read();
      if (part.done) break;
      if (chunks.length + part.value.length > limit) {
        await reader.cancel();
        return null;
      }
      chunks.push(...part.value);
    }
    return new TextDecoder().decode(Uint8Array.from(chunks));
  } catch {
    return null;
  }
}
