import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { signOut } from "@/app/account/actions";
import { getVerifiedPrincipal } from "@/lib/auth";
import { createServerPersonalTowerRepository } from "@/lib/personal-towers";
import { protocolStack, categoryLabels, categorySchema } from "@protostack/tower-engine";
import Link from "next/link";
import { redirect } from "next/navigation";

export default async function TowersPage(props: {
  searchParams: Promise<Readonly<Record<string, string | string[] | undefined>>>;
}) {
  const searchParams = await props.searchParams;
  const principal = await getVerifiedPrincipal();
  if (principal.status === "available" && principal.principal.kind === "anonymous") {
    redirect("/sign-in");
  }
  const result =
    principal.status === "available"
      ? await (await createServerPersonalTowerRepository()).list()
      : { status: "unavailable" as const };

  return (
    <main id="main-content">
      <SiteHeader status="Private towers" />
      <section className="tower-shell" aria-labelledby="towers-heading">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Your goals, separated clearly</p>
            <h1 id="towers-heading">Personal towers.</h1>
          </div>
          <div className="hero-actions">
            <Link className="primary-action" href="/towers/new">
              Create a tower
            </Link>
            <form action={signOut}>
              <button className="secondary-action" type="submit">
                Sign out
              </button>
            </form>
          </div>
        </div>
        {searchParams["status"] === "deleted" ? (
          <p className="notice" role="status">
            Tower deleted.
          </p>
        ) : null}
        {searchParams["error"] === "not-found" ? (
          <p className="notice notice-error" role="alert">
            That tower was not found.
          </p>
        ) : null}
        {result.status === "unavailable" ? (
          <div className="state-card" role="status">
            <h2>Your towers are temporarily unavailable</h2>
            <p>Your public protocol catalog remains available. Try again shortly.</p>
          </div>
        ) : result.value.length === 0 ? (
          <div className="state-card tower-empty">
            <h2>Start with one goal.</h2>
            <p>Save your goal, stack at least two protocols, and choose an outcome to track.</p>
            <Link className="primary-action" href="/towers/new">
              Create your first tower
            </Link>
          </div>
        ) : (
          <>
            {[...categorySchema.options, null].map((key) => {
              const members = result.value.filter((t) => t.category === key);
              return (
                members.length > 0 && (
                  <section
                    key={key ?? "ungrouped"}
                    aria-label={key ? categoryLabels[key] : "Ungrouped"}
                  >
                    <h2>{key ? categoryLabels[key] : "Ungrouped"}</h2>{" "}
                    <ul className="tower-grid">
                      {members.map((tower) => {
                        const stack = protocolStack(tower);
                        return (
                          <li key={tower.id}>
                            <Link href={`/towers/${tower.id}`}>
                              <span>{tower.title}</span>
                              <small>
                                {stack.isDraft ? "Draft · " : ""}
                                {stack.count} {stack.count === 1 ? "protocol" : "protocols"}
                              </small>
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                )
              );
            })}
          </>
        )}
      </section>
      <SiteFooter />
    </main>
  );
}
