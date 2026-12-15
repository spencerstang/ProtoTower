import Link from "next/link";
import { SiteHeader, SiteFooter } from "@/components/site-chrome";
import { categoryLabels } from "@protostack/tower-engine";
import { featuredTowers, featuredSetupPath, healthGoals } from "@/lib/featured-towers";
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
        <h2>Track your health</h2>
        <p>
          Choose the tower that matches your current care. For the medicine option, track only a
          peptide already prescribed for that goal. Keep following your clinician’s advice in either
          tower.
        </p>
        <p>
          For sleep apnea, the medicine option is for adults with obesity and moderate to severe
          obstructive sleep apnea. Leave missing results blank. Changes over time alone cannot tell
          you what caused them.
        </p>
        {healthGoals.map(({ goal, towers }) => (
          <details key={goal} className="featured-plan">
            <summary>{goal}</summary>
            <ul className="tower-grid">
              {towers.map((tower) => (
                <li key={tower.slug}>
                  <h3>{tower.title}</h3>
                  <ol>
                    {tower.protocols.map((proto) => (
                      <li key={proto.title}>
                        <strong>{proto.title}.</strong> {proto.howTo}
                      </li>
                    ))}
                  </ol>
                  <p>{tower.outcome}</p>
                  <ul>
                    {[
                      ...Object.values(tower.measures),
                      ...(tower.numeric
                        ? [tower.numeric.label + " (" + tower.numeric.unit + ")"]
                        : []),
                    ].map((label) => (
                      <li key={label}>{label}</li>
                    ))}
                  </ul>
                  <Link className="primary-action" href={featuredSetupPath(tower.slug)}>
                    Use {tower.title}
                  </Link>
                </li>
              ))}
            </ul>
          </details>
        ))}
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
