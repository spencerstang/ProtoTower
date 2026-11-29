import { redirect } from "next/navigation";
import { SiteHeader } from "@/components/site-chrome";
import { getVerifiedPrincipal } from "@/lib/auth";
import { signInPath } from "@/lib/auth-return";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { oauthClient } from "@protostack/authorization";
import { readFlow } from "@/lib/oauth";
import { decide } from "./actions";
export const metadata = { referrer: "no-referrer" as const };
export default async function Page() {
  const flow = await readFlow();
  const user = await getVerifiedPrincipal();
  if (user.status === "available" && user.principal.kind === "anonymous")
    redirect(signInPath("/oauth/consent"));
  const db = await createSupabaseServerClient();
  const list = oauthClient
    .array()
    .safeParse((await db?.rpc("oauth_client_manage", { op: "list" }))?.data);
  const client =
    list.success && flow
      ? list.data.find((c) => c.id === flow.client && c.redirectUri === flow.callback)
      : null;
  const labels = {
    write: "Create and edit records",
    delete: "Delete records with confirmation",
    share: "Change sharing with confirmation",
  };
  return (
    <main id="main-content">
      <SiteHeader status="Private account" />
      <section className="tower-shell">
        <h1>Authorize your assistant</h1>
        {flow && client ? (
          <form action={decide} className="stacked-form">
            <p>
              <strong>{client.name}</strong> is requesting access to your towers. After approval you
              will return to <strong>{new URL(client.redirectUri).host}</strong>.
            </p>
            <p>
              Read your towers and measurements. Access can be renewed for up to one year. Revoke it
              in Account → Connect my assistant.
            </p>
            {flow.scopes
              .filter((s) => s !== "read")
              .map((s) => (
                <label key={s}>
                  <input name="scope" type="checkbox" value={s} defaultChecked />
                  {labels[s]}
                </label>
              ))}
            <button className="primary-action" name="decision" value="approve">
              Allow connection
            </button>
            <button className="secondary-action" name="decision" value="deny">
              Decline
            </button>
          </form>
        ) : (
          <p>
            This request has expired or the callback does not match a client registered in this
            account. Restart the connection from your assistant.
          </p>
        )}
      </section>
    </main>
  );
}
