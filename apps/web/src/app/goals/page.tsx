import Link from "next/link";
import { SiteHeader, SiteFooter } from "@/components/site-chrome";
import { categoryLabels } from "@protostack/tower-engine";
import { getComparisons } from "@/lib/comparisons";
export default async function GoalsPage() {
  const goals = await getComparisons();
  return (
    <main id="main-content">
      <SiteHeader />
      <section className="tower-shell">
        <p className="eyebrow">Penny Proto · ProtoTower’s research bot</p>
        <h1>One goal, two ways to try it.</h1>
        <p>
          Pick a goal to see what each group tried, what the source reported, and how ProtoTower
          members did.
        </p>
        {goals ? (
          <ul className="tower-grid">
            {goals.map((g) => (
              <li key={g.slug}>
                <Link href={"/goals/" + g.slug}>
                  <small>{categoryLabels[g.category]}</small>
                  <span>{g.title}</span>
                  <small>{g.arms.map((a) => a.title).join(" or ")}</small>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p role="status">Comparisons are temporarily unavailable.</p>
        )}
      </section>
      <SiteFooter />
    </main>
  );
}
