import Link from "next/link";
import { SiteHeader, SiteFooter } from "@/components/site-chrome";
import { categoryLabels } from "@protostack/tower-engine";
import { featuredTowers } from "@/lib/featured-towers";
import { getComparisons } from "@/lib/comparisons";
export default async function GoalsPage() {
  const goals = await getComparisons();
  return (
    <main id="main-content">
      <SiteHeader />
      <section className="tower-shell">
        <h1>Choose a goal</h1>
        <ul className="tower-grid">
          {featuredTowers.map((goal) => (
            <li key={goal.slug}>
              <Link href={`/goals/featured/${goal.slug}`}>
                <small>{categoryLabels[goal.category]}</small>
                <span>{goal.title}</span>
              </Link>
            </li>
          ))}
        </ul>
        <h2>One goal, two ways to try it</h2>
        <p>Compare two plans for the same goal and see what others have reported.</p>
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
