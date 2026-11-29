"use server";
import { clientReceipt, redirectUri } from "@protostack/authorization";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
export async function registerClient(form: FormData) {
  const url = redirectUri.safeParse(form.get("callback")),
    name = form.get("name");
  if (!url.success || typeof name !== "string" || !name.trim() || name.length > 80) return null;
  const db = await createSupabaseServerClient();
  const r = await db?.rpc("oauth_client_manage", {
    op: "create",
    label: name.trim(),
    callback: url.data,
    confidential: form.get("confidential") === "on",
  });
  const result = clientReceipt.safeParse(r?.data);
  if (!result.success) return null;
  revalidatePath("/account/assistant");
  return result.data;
}
export async function revokeClient(form: FormData) {
  const id = form.get("client");
  if (typeof id !== "string") throw Error("Missing client");
  const db = await createSupabaseServerClient();
  const r = await db?.rpc("oauth_client_manage", { op: "remove", client: id });
  if (!r || r.error) throw Error("Could not revoke connection");
  revalidatePath("/account/assistant");
}
