import Link from "next/link";
import { publicPreviewSchema, type PersonalTower } from "@protostack/tower-engine";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { managePublication, changeInvitation } from "@/app/towers/publication-actions";
import { TowerGroupSelect } from "./tower-group-select";
import { PublicTowerPlan } from "./public-tower-plan";
export async function TowerPublicationPanel({ tower }: { tower: PersonalTower }) {
  const db = await createSupabaseServerClient();
  if (!db)
    return (
      <p id="sharing" role="status">
        Sharing is temporarily unavailable.
      </p>
    );
  const [draft, edition, invitations] = await Promise.all([
    db.rpc("tower_public_preview", { tid: tower.id }),
    db.from("public_tower_editions").select("id").eq("id", tower.id).maybeSingle(),
    db.rpc("manage_plan_invitation", { tid: tower.id, op: "list" }),
  ]);
  const plan = publicPreviewSchema.safeParse(draft.data);
  if (edition.error || draft.error || !plan.success)
    return (
      <p id="sharing" role="status">
        Sharing is temporarily unavailable.
      </p>
    );
  const fields = (
    <>
      <input type="hidden" name="towerId" value={tower.id} />
      <input type="hidden" name="revision" value={tower.revision} />
    </>
  );
  return (
    <section id="sharing" className="publication-panel" aria-labelledby="sharing-heading">
      <h2 id="sharing-heading">Group and visibility</h2>
      {edition.data ? (
        <>
          <p>
            Public · <Link href={`/explore/${tower.id}`}>Open public tower</Link>
          </p>
          <form action={managePublication}>
            {fields}
            <button className="secondary-action" name="operation" value="unpublish">
              Make private
            </button>
          </form>
        </>
      ) : (
        <p>Only you can see this tower.</p>
      )}
      <form action={managePublication} className="stacked-form">
        {fields}
        <TowerGroupSelect category={tower.category} />
        <button className="secondary-action" name="operation" value="category">
          Save group
        </button>
        {plan.data.protocols.length >= 2 ? (
          <details open={!edition.data && tower.audience === "shared"}>
            <summary>{edition.data ? "Review public update" : "Review for publication"}</summary>
            <p>
              Anyone can browse the published copy or open its link. Your check-ins, recorded values
              and personal notes stay private. Later edits appear when you publish an update.
            </p>
            <h3>{plan.data.title}</h3>
            <PublicTowerPlan plan={plan.data} />
            <label>
              Public attribution
              <select
                name="identity"
                defaultValue={tower.audience === "shared" ? tower.identity : "anonymous"}
              >
                <option value="anonymous">Anonymous</option>
                <option value="named">My account pseudonym, if set</option>
              </select>
            </label>
            <p>Choose a group above for the public directory.</p>
            <button className="primary-action" name="operation" value="publish">
              {edition.data ? "Publish updated tower" : "Publish tower"}
            </button>
          </details>
        ) : (
          <p>Add a second protocol to publish this tower.</p>
        )}
      </form>
      <details id="private-sharing">
        <summary>Share privately with someone</summary>
        <p>
          The recipient signs in with the email you enter and opens Account → Shared with you. They
          see a copy of the plan below.
        </p>
        <h3>{plan.data.title}</h3>
        <PublicTowerPlan plan={plan.data} />
        {plan.data.protocols.length >= 2 && (
          <form action={changeInvitation} className="stacked-form">
            {fields}
            <label>
              Recipient email
              <input type="email" name="email" required maxLength={254} />
            </label>
            <label>
              <input type="checkbox" required name="confirm" value="true" />
              Share this copy with the recipient
            </label>
            <button className="secondary-action">Create private invitation</button>
          </form>
        )}
        {invitations.error ? (
          <p>Invitation list unavailable.</p>
        ) : (
          Array.isArray(invitations.data) &&
          invitations.data.map((item) => {
            if (
              !item ||
              typeof item !== "object" ||
              Array.isArray(item) ||
              typeof item["id"] !== "string" ||
              typeof item["email"] !== "string"
            )
              return null;
            return (
              <form action={changeInvitation} key={item["id"]}>
                {fields}
                <input type="hidden" name="invitation" value={item["id"]} />
                <button className="secondary-action" name="confirm" value="true">
                  Revoke access for {item["email"]}
                </button>
              </form>
            );
          })
        )}
      </details>
    </section>
  );
}
