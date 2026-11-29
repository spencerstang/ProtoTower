"use server";
import { categorySchema, towerIdSchema, towerRevisionSchema } from "@protostack/tower-engine";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getVerifiedPrincipal } from "@/lib/auth";

export async function managePublication(form: FormData): Promise<void> {
  const principal = await getVerifiedPrincipal();
  if (principal.status !== "available" || principal.principal.kind !== "authenticated")
    redirect("/sign-in");
  const id = towerIdSchema.safeParse(form.get("towerId"));
  if (!id.success) redirect("/towers?error=not-found");
  const dest = `/towers/${id.data}`;
  const revision = form.get("revision");
  const rev = towerRevisionSchema.safeParse(
    typeof revision === "string" && /^\d+$/u.test(revision) ? Number(revision) : null,
  );
  const op = form.get("operation"),
    raw = form.get("category");
  const group = categorySchema.nullable().safeParse(raw === "" ? null : raw);
  const byline = form.get("identity") ?? "anonymous";
  if (
    !rev.success ||
    !group.success ||
    (op !== "category" && op !== "publish" && op !== "unpublish") ||
    (op === "publish" && !group.data) ||
    (byline !== "named" && byline !== "anonymous")
  )
    redirect(dest + "?error=publication#sharing");
  const db = await createSupabaseServerClient();
  if (!db) redirect(dest + "?error=unavailable");
  const { error } = await db.rpc("manage_tower_publication", {
    tid: id.data,
    expected_revision: rev.data,
    operation: op,
    group_key: group.data,
    attribution: byline,
  });
  if (error)
    redirect(dest + (error.code === "40001" ? "?error=stale" : "?error=publication") + "#sharing");
  redirect(
    dest +
      "?status=" +
      ({ category: "group-saved", publish: "published", unpublish: "unpublished" } as const)[op] +
      "#sharing",
  );
}
