import Link from "next/link";
import { publicPreviewSchema, type PersonalTower } from "@protostack/tower-engine";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  managePublication,
  changeInvitation,
  createVariant,
  updateAdoptedTower,
} from "@/app/towers/publication-actions";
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
  const [draft, edition, invitations, policy] = await Promise.all([
    db.rpc("tower_public_preview", { tid: tower.id }),
    db.from("public_tower_editions").select("id").eq("id", tower.id).maybeSingle(),
    db.rpc("manage_plan_invitation", { tid: tower.id, op: "list" }),
    db.rpc("tower_edit_policy", { tid: tower.id }),
  ]);
  const plan = publicPreviewSchema.safeParse(draft.data);
  if (edition.error || draft.error || !plan.success)
    return (
      <p id="sharing" role="status">
        Sharing is temporarily unavailable.
      </p>
    );
  const rule =
    policy.data && typeof policy.data === "object" && !Array.isArray(policy.data)
      ? policy.data
      : null;
  const fields = (
    <>
      <input type="hidden" name="towerId" value={tower.id} />
      <input type="hidden" name="revision" value={tower.revision} />
    </>
  );
  return (
    <section id="sharing" className="publication-panel" aria-labelledby="sharing-heading">
      <h2 id="sharing-heading">Group and visibility</h2>
      {rule?.["locked"] === true ? (
        <>
          <p>
            Someone has adopted this tower. You can change its group, request a spelling correction,
            or add an optional measure. Create a variant to try a different goal, protocol, or
            success measure.
          </p>
          <details>
            <summary>Request a typo fix</summary>
            <form action={updateAdoptedTower} className="stacked-form">
              {fields}
              <label>
                Wording to correct
                <select name="correction">
                  {[
                    ["title", tower.id, tower.title],
                    ...tower.protocols.flatMap((p) => [
                      ["protocol_title", p.id, p.title],
                      ["how_to", p.id, p.howTo],
                    ]),
                    ...tower.metrics.map((m) => ["label", m.id, m.label]),
                  ].map((entry) => (
                    <option key={JSON.stringify(entry)} value={JSON.stringify(entry)}>
                      {entry[2]}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Corrected wording
                <input name="replacement" maxLength={280} required />
              </label>
              <p>A ProtoTower admin reviews whether the meaning stays the same.</p>
              <button>Request review</button>
            </form>
          </details>
          <details>
            <summary>Add an optional measure</summary>
            <form action={updateAdoptedTower} className="stacked-form">
              {fields}
              <label>
                Measure name
                <input name="label" maxLength={80} required />
              </label>
              <label>
                Response type
                <select name="shape">
                  <option value="number">Number</option>
                  <option value="text">Text</option>
                  <option value="rating">Rating</option>
                </select>
              </label>
              <button name="operation" value="measure">
                Add optional measure
              </button>
            </form>
          </details>
        </>
      ) : (
        rule && <p>You can edit the entire plan until another person adopts it.</p>
      )}
      {typeof rule?.["parent"] === "string" && (
        <p>
          Variant of <Link href={"/towers/" + rule["parent"]}>your original tower</Link>
        </p>
      )}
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
          Update Tower
        </button>
        {plan.data.protocols.length >= 2 ? (
          <details open={!edition.data && tower.audience === "shared"}>
            <summary>{edition.data ? "Review public update" : "Review for publication"}</summary>
            <p>
              Anyone can browse the published copy or open its link. Your check-ins, recorded values
              and personal notes stay private. Publishing alone leaves the plan editable.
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
      <details id="create-variant">
        <summary>Create a variant</summary>
        <p>Start a private copy with the same plan and a fresh outcome history.</p>
        <form action={createVariant} className="stacked-form">
          {fields}
          <label>
            Variant name
            <input
              name="name"
              maxLength={80}
              required
              defaultValue={tower.title.slice(0, 70) + " (variant)"}
            />
          </label>
          <button className="secondary-action">Create variant</button>
        </form>
      </details>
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
