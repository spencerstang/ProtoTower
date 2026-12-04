"use server";
import { redirect } from "next/navigation";
import { getVerifiedPrincipal } from "@/lib/auth";
import { signInPath } from "@/lib/auth-return";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { towerIdSchema } from "@protostack/tower-engine";

export async function tryComparison(form: FormData) {
  const goal = String(form.get("goal")),
    arm = String(form.get("arm"));
  if (!/^[a-z0-9-]{3,80}$/.test(goal)) redirect("/goals");
  const dest = "/goals/" + goal;
  const principal = await getVerifiedPrincipal();
  if (principal.status === "available" && principal.principal.kind === "anonymous")
    redirect(signInPath(dest));
  const db = await createSupabaseServerClient();
  const r = await db?.rpc("try_comparison", { goal_slug: goal, arm_slug: arm });
  if (!r?.data || r.error)
    redirect(dest + "?error=" + (r?.error?.message.includes("Tower limit") ? "limit" : "start"));
  redirect("/towers/" + r.data + "#comparison");
}
export async function reportComparison(form: FormData) {
  const tid = towerIdSchema.parse(form.get("towerId")),
    db = await createSupabaseServerClient();
  const r = await db?.rpc("report_comparison", {
    tid,
    rating: String(form.get("outcome")),
    changed: form.get("changed") === "yes",
  });
  redirect(
    "/towers/" + tid + (r && !r.error ? "?status=comparison" : "?error=comparison") + "#comparison",
  );
}

export async function rateProtocol(form: FormData) {
  const slug = String(form.get("slug"));
  if (!/^[a-z0-9-]{3,80}$/.test(slug)) redirect("/protocols");
  const db = await createSupabaseServerClient();
  const r = await db?.rpc("comparison_protocol_feedback", {
    block_slug: slug,
    stars_in: Number(form.get("stars")),
  });
  redirect(
    "/protocols/" + slug + (r && !r.error ? "?rating=saved" : "?rating=error") + "#member-rating",
  );
}
