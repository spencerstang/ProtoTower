import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteHeader, SiteFooter } from "@/components/site-chrome";
import { categoryLabels } from "@protostack/tower-engine";
import { getComparisons } from "@/lib/comparisons";
import { tryComparison } from "../actions";
import styles from "./comparison.module.css";

export default async function GoalPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const [goals, { slug }, { error }] = await Promise.all([getComparisons(), params, searchParams]);
  if (!goals) throw Error("Comparisons temporarily unavailable");
  const g = goals.find((x) => x.slug === slug);
  if (!g) notFound();
  return (
    <main id="main-content">
      <SiteHeader />
      <section className={styles["shell"]}>
        <Link className="back-link" href="/goals">
          ← Compare goals
        </Link>
        <p className="eyebrow">{categoryLabels[g.category]} · Penny Proto, research bot</p>
        <h1>{g.title}</h1>
        <p>{g.question}</p>
        <section className={styles["common"]}>
          <div>
            <h2>Both towers use</h2>
            <strong>{g.shared.title}</strong>
            <p>{g.shared.steps}</p>
            <Link href={"/protocols/" + g.shared.slug}>Use this protocol</Link>
          </div>
          <div>
            <h2>How to tell if it worked</h2>
            <strong>{g.deadline}</strong>
            <p>{g.measure}</p>
          </div>
        </section>
        {error && (
          <p role="alert">
            {error === "limit"
              ? "Your account has reached its twelve-tower limit."
              : "Could not start this tower. Please try again."}
          </p>
        )}
        <div className={styles["arms"]}>
          {g.arms.map((a) => {
            const c = a.counts,
              n = c.reported - c.adapted;
            const estimate = a.prior === null ? null : (c.met + a.prior) / (n + 1);
            return (
              <article className={styles["arm"]} key={a.slug}>
                <h2>{a.title}</h2>
                <p>{a.steps}</p>
                <Link href={"/protocols/" + a.slug}>Use this protocol</Link>
                <h3>Source result</h3>
                <p>{a.result}</p>
                <h3>Member results</h3>
                <p>
                  {c.started} started · {c.reported} reported · {c.met} met the goal on the original
                  plan
                </p>
                {n > 0 && (
                  <p>
                    {Math.round((100 * c.met) / n)}% met the goal among {n} who reported on the
                    original plan. {c.partial} partly met · {c.missed} missed · {c.stopped} stopped
                    early.
                  </p>
                )}
                {c.adapted > 0 && <p>{c.adapted} reported using an adapted plan.</p>}
                <p>
                  {estimate === null
                    ? "The study gives no success rate for this target."
                    : (n ? "Estimate with Penny’s one vote: " : "Penny’s starting estimate: ") +
                      Math.round(100 * estimate) +
                      "%"}
                </p>
                <form action={tryComparison}>
                  <input type="hidden" name="goal" value={g.slug} />
                  <input type="hidden" name="arm" value={a.slug} />
                  <button className="primary-action" aria-label={"Try this tower: " + a.title}>
                    Try this tower
                  </button>
                </form>
              </article>
            );
          })}
        </div>
        <p>
          Starting a tower adds one to its public count. Your copy is private. You choose whether to
          share a result.
        </p>
        <h2>Where this comes from</h2>
        <p>{g.context}</p>
        <p>
          {g.source.authors}. {g.source.locator}. <a href={g.source.url}>{g.source.title}</a>
        </p>
        <details>
          <summary>How Penny counts results</summary>
          <p>
            A study result with a matching target carries the weight of one member report. Each
            member can contribute one result per tower. Only original-plan reports enter the
            estimate. People choose their own towers, so differences can also reflect who took part.
          </p>
        </details>
      </section>
      <SiteFooter />
    </main>
  );
}
