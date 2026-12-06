import { TowerSetupForm } from "@/components/tower-setup-form";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { signInPath } from "@/lib/auth-return";
import { getVerifiedPrincipal } from "@/lib/auth";
import { createServerProtocolCatalogRepository } from "@/lib/protocol-catalog";
import { clipPlainLine } from "@/lib/tower-setup-form";
import { isFeatureEnabled } from "@protostack/configuration";
import { featuredTowers, featuredSetupPath } from "@/lib/featured-towers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createConfiguredTower } from "../../product-actions";

export default async function DetailedTowerPage(props: {
  searchParams: Promise<Readonly<Record<string, string | string[] | undefined>>>;
}) {
  const searchParams = await props.searchParams;
  const featured = featuredTowers.find((tower) => tower.slug === searchParams["featured"]);
  const single =
    typeof searchParams["protocol"] === "string" &&
    /^[a-z0-9-]{3,80}$/.test(searchParams["protocol"])
      ? searchParams["protocol"]
      : null;
  const principal = await getVerifiedPrincipal();
  if (principal.status === "available" && principal.principal.kind === "anonymous") {
    redirect(
      signInPath(
        featured
          ? featuredSetupPath(featured.slug)
          : single
            ? "/towers/new/detailed?protocol=" + single
            : "/towers/new/detailed",
      ),
    );
  }
  const error = typeof searchParams["error"] === "string" ? searchParams["error"] : null;
  const outcomesEnabled = isFeatureEnabled("outcomes");
  const catalog =
    principal.status === "available" && outcomesEnabled
      ? await createServerProtocolCatalogRepository().listPublished()
      : { status: "unavailable" as const };
  const starters =
    catalog.status === "available"
      ? catalog.value.map((protocol) => ({
          id: protocol.id,
          version: protocol.version,
          title: protocol.title,
          howTo: clipPlainLine(protocol.summary),
          details: protocol,
        }))
      : [];

  const selected =
    catalog.status === "available" ? catalog.value.find((p) => p.slug === single) : undefined;
  return (
    <main id="main-content">
      <SiteHeader status="Private towers" />
      <section className="auth-shell" aria-labelledby="detailed-tower-heading">
        <Link className="back-link" href="/towers/new">
          ← One question
        </Link>
        {!featured && <p className="eyebrow">Optional</p>}
        <h1 id="detailed-tower-heading">
          {featured ? "Here’s your tower." : "Choose the pieces yourself."}
        </h1>
        <p>
          {featured
            ? "Your actions and check-in are filled in. Review them, make any changes, and save your plan."
            : "Choose a goal, stack 2–20 protocols, and pick an outcome to measure. You can save one protocol as a draft and add the next later."}
        </p>
        {principal.status === "unavailable" || !outcomesEnabled ? (
          <div className="state-card" role="status">
            <h2>Tower creation is temporarily unavailable</h2>
            <p>Try again shortly.</p>
          </div>
        ) : (
          <TowerSetupForm
            key={featured?.slug ?? "blank"}
            initialProtocol={selected ? selected.id + "@" + selected.version : undefined}
            featured={featured}
            action={createConfiguredTower}
            starters={starters}
            catalogUnavailable={catalog.status === "unavailable"}
            error={error}
            submitLabel="Create tower"
          />
        )}
      </section>
      <SiteFooter />
    </main>
  );
}
