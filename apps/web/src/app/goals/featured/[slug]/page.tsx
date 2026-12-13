import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { featuredSetupPath, featuredTowers } from "@/lib/featured-towers";
import Link from "next/link";
import { notFound } from "next/navigation";

export default async function FeaturedGoalPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const goal = featuredTowers.find((item) => item.slug === slug);
  if (!goal) notFound();

  return (
    <main id="main-content">
      <SiteHeader />
      <section className="auth-shell featured-plan" aria-labelledby="goal-heading">
        <Link className="back-link" href="/goals">
          ← Browse goals
        </Link>
        <h1 id="goal-heading">{goal.title}</h1>
        <h2>Two things to try</h2>
        <ol>
          {goal.protocols.map((action) => (
            <li key={action.title}>
              <strong>{action.title}.</strong> {action.howTo}
            </li>
          ))}
        </ol>
        <h2>How will you know it helped?</h2>
        <p>{goal.outcome}</p>
        <Link className="primary-action" href={featuredSetupPath(goal.slug)}>
          Use this plan
        </Link>
        <details>
          <summary>Evidence behind this plan</summary>
          <p>{goal.context}</p>
          <a href={goal.href}>{goal.source}</a>
        </details>
      </section>
      <SiteFooter />
    </main>
  );
}
