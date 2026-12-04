import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { featuredTowers, featuredSetupPath } from "@/lib/featured-towers";
import { categoryLabels, categorySchema } from "@protostack/tower-engine";
import styles from "./homepage.module.css";

export const metadata: Metadata = {
  description: "Set a goal. Stack two or more protocols. Track what changes with ProtoTower.",
};

export default function LandingPage() {
  return (
    <main className={styles["homepage"]} id="main-content">
      <SiteHeader />

      <section className={styles["hero"]} aria-labelledby="homepage-heading">
        <div className={styles["heroInner"]}>
          <div className={styles["intro"]}>
            <h1 id="homepage-heading">
              Find what works <br />
              for you.
            </h1>
            <p>Set a goal. Stack two or more protocols. Track what changes.</p>
            <div className={styles["actions"]}>
              <Link className={styles["start"]} href="/towers/new">
                Start a tower
              </Link>
              <Link className={styles["browse"]} href="/protocols">
                Browse protocols <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>

          <div className={styles["illustration"]}>
            <Image
              className={styles["tower"]}
              src="/precision-tower.webp"
              alt=""
              width={1024}
              height={1024}
              unoptimized
              fetchPriority="high"
            />
            <ol className={styles["labels"]} aria-label="Parts of a tower">
              <li>Goal</li>
              <li>Protocols</li>
              <li>Outcome</li>
            </ol>
          </div>
        </div>
      </section>

      <section className={styles["featured"]} aria-labelledby="try-a-tower" id="featured-towers">
        <h2 id="try-a-tower">Try a tower</h2>
        <div className={styles["cardGrid"]}>
          {featuredTowers.map((tower) => (
            <article key={tower.slug} className={styles["card"]} aria-labelledby={tower.slug}>
              <h3 id={tower.slug}>{tower.title}</h3>
              <div className={styles["evidence"]}>
                <strong aria-hidden={tower.slug === "dog-trick" ? true : undefined}>
                  {tower.result}
                </strong>
                <span>
                  {tower.resultLabel}
                  {tower.slug === "dog-trick" && " (1 of 3)"}
                </span>
              </div>
              <details className={styles["source"]}>
                <summary>Evidence details</summary>
                <p>{tower.context}</p>
                {tower.slug === "dog-trick" && (
                  <p>
                    Evidence scale: one star for expert guidance, two for a direct controlled study,
                    three for replicated controlled findings.
                  </p>
                )}
                <a href={tower.href}>{tower.source}</a>
              </details>
              <h4>Protocols</h4>
              <ol>
                {tower.protocols.map((protocol) => (
                  <li key={protocol.title}>
                    <strong>{protocol.title}.</strong> {protocol.howTo}
                  </li>
                ))}
              </ol>
              <h4>What to track</h4>
              <p>{tower.outcome}</p>
              <Link
                className={styles["cardAction"]}
                aria-label={`Use this tower: ${tower.title}`}
                href={featuredSetupPath(tower.slug)}
              >
                Use this tower <span aria-hidden="true">→</span>
              </Link>
            </article>
          ))}
        </div>
      </section>

      <section className={styles["browseGroups"]} aria-labelledby="groups-heading">
        <Link className={styles["browse"]} href="/goals">
          Compare two towers for one goal →
        </Link>
        <h2 id="groups-heading">Explore public towers</h2>
        <nav className="tower-groups" aria-label="Browse towers by group">
          {categorySchema.options.map((key) => (
            <Link key={key} href={`/explore?group=${key}`}>
              {categoryLabels[key]}
            </Link>
          ))}
        </nav>
      </section>
      <SiteFooter />
    </main>
  );
}
