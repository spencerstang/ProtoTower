import { AdoptTowerForm } from "@/components/adopt-tower-form";
import Link from "next/link";
import { redirect } from "next/navigation";
import { SiteHeader, SiteFooter } from "@/components/site-chrome";
import { PublicTowerPlan } from "@/components/public-tower-plan";
import { publicPreviewSchema } from "@protostack/tower-engine";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getVerifiedPrincipal } from "@/lib/auth";
import { signInPath } from "@/lib/auth-return";
export default async function Invitations({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const principal = await getVerifiedPrincipal();
  if (principal.status === "available" && principal.principal.kind === "anonymous")
    redirect(signInPath("/account/invitations"));
  const client = await createSupabaseServerClient();
  const result = await client?.rpc("received_tower_plans");
  const plans = Array.isArray(result?.data)
    ? result.data.flatMap((row) => {
        if (!row || typeof row !== "object" || Array.isArray(row) || typeof row["id"] !== "string")
          return [];
        const parsed = publicPreviewSchema.safeParse(row["plan"]);
        return parsed.success ? [{ id: row["id"], plan: parsed.data }] : [];
      })
    : [];
  return (
    <main id="main-content">
      {(await searchParams).error === "adoption" && (
        <p role="alert">
          Adoption could not be completed. Check your tower limit and ask the author to share their
          latest plan.
        </p>
      )}
      <SiteHeader status="Private account" />
      <section className="tower-shell">
        <Link href="/account">← Account settings</Link>
        <h1>Shared with you</h1>
        {!result || result.error ? (
          <p>Invitations are temporarily unavailable.</p>
        ) : plans.length ? (
          plans.map(({ id, plan }) => (
            <article key={id}>
              <h2>{plan.title}</h2>
              <PublicTowerPlan plan={plan} />
              <AdoptTowerForm id={id} plan={plan} invited />
            </article>
          ))
        ) : (
          <p>No tower invitations yet.</p>
        )}
      </section>
      <SiteFooter />
    </main>
  );
}
