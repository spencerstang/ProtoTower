import { OAuthRegister } from "./oauth-register";
import { revokeClient } from "./oauth-actions";
import { oauthClient } from "@protostack/authorization";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import Link from "next/link";
import { getVerifiedPrincipal } from "@/lib/auth";
import { signInPath } from "@/lib/auth-return";
import { redirect, notFound } from "next/navigation";
import { assistantReviewSchema, metricScale } from "@protostack/outcomes-engine";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { Connect } from "./connect";
import { manage } from "./actions";
export default async function AssistantPage({
  searchParams,
}: {
  searchParams: Promise<{ result?: string; confirm?: string }>;
}) {
  const principal = await getVerifiedPrincipal();
  if (principal.status === "available" && principal.principal.kind === "anonymous")
    redirect(signInPath("/account/assistant"));
  const client = await createSupabaseServerClient();
  const response = await client?.rpc("manage_tower_assistant", { operation: "list" });
  if (response?.error?.code === "42501") notFound();
  const view = assistantReviewSchema.safeParse(response?.data);
  const audit = await client?.rpc("my_assistant_audit");
  const history = Array.isArray(audit?.data)
    ? audit.data.flatMap((row) => {
        if (!row || typeof row !== "object" || Array.isArray(row)) return [];
        const { id, operation, occurred_at } = row;
        return typeof id === "number" &&
          typeof operation === "string" &&
          typeof occurred_at === "string"
          ? [{ id, operation, occurred_at }]
          : [];
      })
    : [];
  const oauth = oauthClient
    .array()
    .safeParse((await client?.rpc("oauth_client_manage", { op: "list" }))?.data);
  const deliveries = await client?.rpc("my_reminder_subscriptions");
  const subscriptions = Array.isArray(deliveries?.data)
    ? deliveries.data.flatMap((row) => {
        if (
          !row ||
          typeof row !== "object" ||
          Array.isArray(row) ||
          typeof row["id"] !== "string" ||
          typeof row["host"] !== "string" ||
          typeof row["expires"] !== "string"
        )
          return [];
        return [
          {
            id: row["id"],
            host: row["host"],
            verified: row["verified"] === true,
            expires: row["expires"],
            last: typeof row["lastAccepted"] === "string" ? row["lastAccepted"] : null,
          },
        ];
      })
    : [];
  const action = manage;
  const { result, confirm } = await searchParams;
  const messages: Readonly<Record<string, string>> = {
    approve: "Review saved.",
    decline: "Proposal declined.",
    revoke: "Connection revoked.",
    error: "Could not apply this change. Review the latest Tower and proposal.",
  };
  return (
    <main id="main-content">
      <SiteHeader status="Private account" />
      <section className="tower-shell assistant-shell" aria-labelledby="assistant-heading">
        <Link className="back-link" href="/account">
          ← Account settings
        </Link>
        <h1 id="assistant-heading">Connect my assistant</h1>
        {view.success ? (
          <>
            {result && messages[result] && <p role="status">{messages[result]}</p>}
            <Connect active={view.data.active} />
            <OAuthRegister />
            {subscriptions.length > 0 && (
              <section aria-label="Reminder destinations">
                <h2>Reminder destinations</h2>
                <ul>
                  {subscriptions.map((s) => (
                    <li key={s.id}>
                      {s.host} · {s.verified ? "Verified" : "Awaiting verification"} · expires{" "}
                      {s.expires.slice(0, 10)} UTC.{" "}
                      {s.last ? "Last reminder accepted " + s.last : "No check-ins delivered yet."}
                    </li>
                  ))}
                </ul>
              </section>
            )}
            {oauth.success &&
              oauth.data.map((c) => (
                <form key={c.id} action={revokeClient}>
                  <input type="hidden" name="client" value={c.id} />
                  <details>
                    <summary>
                      {c.name} · {c.connected ? "Connected" : "Registered"}
                    </summary>
                    <p>Client ID {c.id}</p>
                    <p>Callback {c.redirectUri}</p>
                    <button className="secondary-action">Revoke {c.name} and remove client</button>
                  </details>
                </form>
              ))}
            {view.data.expires && (
              <section aria-label="Connection details">
                <p>
                  Connection expires {view.data.expires.slice(0, 10)} UTC. Last used{" "}
                  {view.data.lastUsed?.slice(0, 10) ?? "never"}.
                </p>
                {confirm === "revoke" ? (
                  <form action={action}>
                    <h2>Revoke this connection?</h2>
                    <p>
                      Your assistant will immediately lose access to every Tower in your account.
                    </p>
                    <Link href="/account/assistant">Cancel</Link>{" "}
                    <button className="secondary-action" name="operation" value="revoke">
                      Confirm revocation
                    </button>
                  </form>
                ) : (
                  <Link href="/account/assistant?confirm=revoke">Revoke connection</Link>
                )}
              </section>
            )}
            <details>
              <summary>Assistant activity</summary>
              {history.length ? (
                <ul>
                  {history.map((row) => (
                    <li key={row["id"]}>
                      {row.operation} · <time dateTime={row.occurred_at}>{row.occurred_at}</time>
                    </li>
                  ))}
                </ul>
              ) : (
                <p>No assistant activity recorded.</p>
              )}
            </details>
            <h2>Proposed measurements</h2>
            {!view.data.pending.length && <p>No pending proposals.</p>}
            {view.data.pending.map((p) => (
              <form key={p.id} action={action}>
                <input type="hidden" name="proposal" value={p.id} />
                <input type="hidden" name="tid" value={p.towerId} />
                <p>
                  {p.goal} · {p.label} · {metricScale(p.shape, p.unit) ?? p.shape} · optional
                </p>
                {p.stale ? (
                  <p>The Tower has changed. Ask your assistant for an updated proposal.</p>
                ) : (
                  <button className="secondary-action" name="operation" value="approve">
                    Approve {p.label}
                  </button>
                )}{" "}
                <button className="secondary-action" name="operation" value="decline">
                  Decline {p.label}
                </button>
              </form>
            ))}
          </>
        ) : (
          <p role="status">Assistant connections are temporarily unavailable.</p>
        )}
      </section>
      <SiteFooter />
    </main>
  );
}
