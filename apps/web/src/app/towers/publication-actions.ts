"use server";
import { signInPath } from "@/lib/auth-return";
import {
  publicPreviewSchema,
  categorySchema,
  towerIdSchema,
  towerRevisionSchema,
} from "@protostack/tower-engine";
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

export async function changeInvitation(form: FormData) {
  const id = towerIdSchema.parse(form.get("towerId"));
  const invitation = form.get("invitation");
  const db = await createSupabaseServerClient();
  const result = await db?.rpc("manage_plan_invitation", {
    tid: id,
    op: invitation ? "revoke" : "invite",
    ...(invitation
      ? { invitation: towerIdSchema.parse(invitation) }
      : { email: String(form.get("email") ?? "") }),
    confirmed: form.get("confirm") === "true",
  });
  redirect(
    "/towers/" +
      id +
      (result && !result.error ? "?status=invitation" : "?error=invitation") +
      "#private-sharing",
  );
}

export async function createVariant(form: FormData) {
  const id = towerIdSchema.parse(form.get("towerId"));
  const revision = towerRevisionSchema.parse(Number(form.get("revision")));
  const db = await createSupabaseServerClient();
  const r = await db?.rpc("create_tower_variant", {
    tid: id,
    expected_revision: revision,
    variant_name: String(form.get("name") ?? "").trim(),
  });
  if (!r?.data || r.error)
    redirect(
      "/towers/" +
        id +
        "?error=" +
        (r?.error?.code === "40001"
          ? "stale"
          : r?.error?.message === "Tower limit reached"
            ? "variant-limit"
            : "variant") +
        "#create-variant",
    );
  redirect("/towers/" + r.data + "?status=variant");
}

export async function adoptTower(form: FormData) {
  const ref = towerIdSchema.parse(form.get("reference"));
  const invited = form.get("invited") === "true";
  const back = invited ? "/account/invitations" : "/explore/" + ref;
  const principal = await getVerifiedPrincipal();
  if (principal.status !== "available" || principal.principal.kind !== "authenticated")
    redirect(signInPath(back));
  const plan = publicPreviewSchema.parse(JSON.parse(String(form.get("plan"))));
  const db = await createSupabaseServerClient();
  const result = await db?.rpc("adopt_tower", {
    reference_id: ref,
    private_invitation: invited,
    reviewed_plan: plan,
  });
  if (!result?.data || result.error) redirect(back + "?error=adoption");
  redirect("/towers/" + result.data);
}
export async function updateAdoptedTower(form: FormData) {
  const id = towerIdSchema.parse(form.get("towerId"));
  const db = await createSupabaseServerClient();
  const measure = form.get("operation") === "measure";
  const [field, row, original] = JSON.parse(String(form.get("correction") ?? "[]")) as string[];
  const result = measure
    ? await db?.rpc("append_optional_measure", {
        tid: id,
        expected_revision: towerRevisionSchema.parse(Number(form.get("revision"))),
        measure_label: String(form.get("label")),
        measure_shape: String(form.get("shape")),
      })
    : await db?.rpc("request_tower_correction", {
        tid: id,
        field_name: field ?? "",
        row_id: towerIdSchema.parse(row),
        old_text: original ?? "",
        new_text: String(form.get("replacement")),
      });
  redirect(
    "/towers/" +
      id +
      (result && !result.error
        ? "?status=" + (measure ? "measure-added" : "correction-requested")
        : "?error=invalid") +
      "#sharing",
  );
}
