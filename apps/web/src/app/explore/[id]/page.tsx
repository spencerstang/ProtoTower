import { AdoptTowerForm } from "@/components/adopt-tower-form";
import Link from "next/link";
import { notFound } from "next/navigation";
import { categoryLabels, towerIdSchema } from "@protostack/tower-engine";
import { getPublicTower } from "@/lib/public-towers";
import { SiteHeader, SiteFooter } from "@/components/site-chrome";
import { PublicTowerPlan } from "@/components/public-tower-plan";

export default async function PublishedTowerPage({
  params,
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
  params: Promise<{ id: string }>;
}) {
  const id = towerIdSchema.safeParse((await params).id);
  if (!id.success) notFound();
  const tower = await getPublicTower(id.data);
  if (!tower) notFound();
  return (
    <main id="main-content">
      {(await searchParams).error === "adoption" && (
        <p role="alert">
          Adoption could not be completed. Check your tower limit and ask the author to share their
          latest plan.
        </p>
      )}
      <SiteHeader />
      <article className="legal-shell">
        <Link className="back-link" href={`/explore?group=${tower.category}`}>
          ← {categoryLabels[tower.category]} towers
        </Link>
        <h1>{tower.title}</h1>
        <p>{tower.byline ? `Published by ${tower.byline}` : "Published anonymously"}</p>
        <PublicTowerPlan plan={tower} />
        <AdoptTowerForm id={tower.id} plan={tower} />
      </article>
      <SiteFooter />
    </main>
  );
}
