"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { oauthClient } from "@protostack/authorization";
import { readFlow, flowCookie } from "@/lib/oauth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
export async function decide(form: FormData) {
  const flow = await readFlow(),
    db = await createSupabaseServerClient();
  if (!flow || !db) throw Error("Connection request expired");
  const clients = oauthClient
    .array()
    .safeParse((await db.rpc("oauth_client_manage", { op: "list" })).data);
  if (
    !clients.success ||
    !clients.data.some((c) => c.id === flow.client && c.redirectUri === flow.callback)
  )
    throw Error("Unknown client or callback");
  const target = new URL(flow.callback);
  if (form.get("decision") === "approve") {
    const scopes = flow.scopes.filter(
      (scope) => scope === "read" || form.getAll("scope").includes(scope),
    );
    const { data, error } = await db.rpc("oauth_consent", {
      client: flow.client,
      callback: flow.callback,
      challenge: flow.challenge,
      requested: scopes,
      resource: flow.resource,
    });
    if (error || typeof data !== "string" || !/^[a-f0-9]{64}$/.test(data))
      throw Error("Could not authorize this connection");
    target.searchParams.set("code", data);
  } else {
    target.searchParams.set("error", "access_denied");
  }
  if (flow.state) target.searchParams.set("state", flow.state);
  (await cookies()).set(flowCookie, "", { path: "/oauth/consent", maxAge: 0 });
  redirect(target.toString());
}
