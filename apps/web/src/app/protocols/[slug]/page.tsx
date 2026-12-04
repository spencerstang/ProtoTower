import { createSupabaseServerClient } from "@/lib/supabase/server";
import { protocolFeedback } from "@protostack/tower-engine";
import { rateProtocol } from "@/app/goals/actions";
import { ProtocolDetailView } from "@/components/protocol-views";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { createServerProtocolCatalogRepository } from "@/lib/protocol-catalog";
import { parseProtocolSlug } from "@protostack/protocol-engine";
import { UnavailableState } from "@protostack/ui";
import Link from "next/link";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function ProtocolDetailPage(
  props: Readonly<{
    params: Promise<{ slug: string }>;
    searchParams: Promise<{ rating?: string }>;
  }>,
) {
  const { slug: untrustedSlug } = await props.params;
  let slug;
  try {
    slug = parseProtocolSlug(untrustedSlug);
  } catch {
    notFound();
  }

  const result = await createServerProtocolCatalogRepository().findPublishedBySlug(slug);
  if (result.status === "unavailable") {
    return (
      <main id="main-content">
        <SiteHeader />
        <UnavailableState
          title="This protocol could not be loaded"
          description="The optional catalog service is temporarily unavailable. No data was changed."
          action={
            <Link className="secondary-action" href="/protocols">
              Return to the catalog
            </Link>
          }
        />
        <SiteFooter />
      </main>
    );
  }

  if (result.value === null) notFound();
  const db = await createSupabaseServerClient();
  const feedback = protocolFeedback.safeParse(
    (await db?.rpc("comparison_protocol_feedback", { block_slug: slug }))?.data,
  );
  const rating = (await props.searchParams).rating;

  return (
    <main id="main-content">
      <SiteHeader />
      <ProtocolDetailView protocol={result.value} />
      {feedback.success && (
        <section className="tower-shell" id="member-rating">
          <h2>Use this protocol</h2>
          <p>
            From Penny Proto’s comparison ·{" "}
            <Link href={"/goals/" + feedback.data.goal}>{feedback.data.title}</Link>
          </p>
          <Link className="secondary-action" href={"/towers/new/detailed?protocol=" + slug}>
            Build a tower with this protocol
          </Link>{" "}
          <Link href={"/protocols#block-" + slug}>Add to an existing tower</Link>
          <h3>Member usefulness rating</h3>
          <p>
            {feedback.data.members
              ? feedback.data.average + " / 5 from " + feedback.data.members + " member ratings."
              : "No member ratings yet."}
          </p>
          {feedback.data.eligible ? (
            <form action={rateProtocol}>
              <input type="hidden" name="slug" value={slug} />
              <label>
                After trying it, how useful was this protocol?
                <select name="stars" required defaultValue={feedback.data.mine ?? ""}>
                  <option value="" disabled>
                    Choose a rating
                  </option>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option value={n} key={n}>
                      {n}
                      {n === 1 ? " · Not useful" : n === 5 ? " · Very useful" : ""}
                    </option>
                  ))}
                </select>
              </label>
              <button className="secondary-action">Save my rating</button>
            </form>
          ) : (
            <p>After adding this protocol to your tower and trying it, return here to rate it.</p>
          )}
          {rating && (
            <p role="status">
              {rating === "saved" ? "Rating saved." : "Could not save your rating."}
            </p>
          )}
        </section>
      )}
      <SiteFooter />
    </main>
  );
}
