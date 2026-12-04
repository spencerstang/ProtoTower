import { getComparisons } from "@/lib/comparisons";
import Link from "next/link";
import { categoryLabels, categorySchema, type TowerCategory } from "@protostack/tower-engine";
import { SiteHeader, SiteFooter } from "@/components/site-chrome";
import { browsePublicTowers } from "@/lib/public-towers";

function directoryUrl(group: TowerCategory | null, page = 0) {
  const params = new URLSearchParams();
  if (group) params.set("group", group);
  if (page) params.set("page", String(page));
  return params.size ? `/explore?${params}` : "/explore";
}
export default async function ExplorePage({
  searchParams,
}: {
  searchParams: Promise<{ group?: string; page?: string }>;
}) {
  const args = await searchParams;
  const group = categorySchema.safeParse(args.group).data ?? null;
  const page =
    typeof args.page === "string" && /^\d{1,5}$/u.test(args.page) ? Number(args.page) : 0;
  const [data, comparisons] = await Promise.all([
    browsePublicTowers(group, page),
    getComparisons(),
  ]);
  return (
    <main id="main-content">
      <SiteHeader />
      <section className="tower-shell">
        <h1>Public towers</h1>
        <p>Explore the protocols people have put together and what they measure.</p>
        <nav className="tower-groups" aria-label="Filter public towers by group">
          {[null, ...categorySchema.options].map((key) => (
            <Link
              key={key ?? "all"}
              aria-current={group === key ? "page" : undefined}
              href={directoryUrl(key)}
            >
              {key ? categoryLabels[key] : "All towers"}
            </Link>
          ))}
        </nav>
        {page === 0 && comparisons && (
          <section>
            <h2>Compare two towers</h2>
            <p>Selected by Penny Proto, ProtoTower’s research bot.</p>
            <ul className="tower-grid">
              {comparisons
                .filter((g) => !group || g.category === group)
                .map((g) => (
                  <li key={g.slug}>
                    <Link href={"/goals/" + g.slug}>
                      <small>{categoryLabels[g.category]}</small>
                      <span>{g.title}</span>
                    </Link>
                  </li>
                ))}
            </ul>
          </section>
        )}
        <h2>Member towers</h2>
        {!data ? (
          <p role="status">Public towers are temporarily unavailable.</p>
        ) : data.towers.length ? (
          <ul className="tower-grid">
            {data.towers.map((t) => (
              <li key={t.id}>
                <Link href={`/explore/${t.id}`}>
                  <small>{categoryLabels[t.category]}</small>
                  <span>{t.title}</span>
                  <small>{t.byline ?? "Anonymous"}</small>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p>No published towers {group ? "in this group " : ""}on this page yet.</p>
        )}
        <nav className="tower-groups" aria-label="Public tower pages">
          {page > 0 && <Link href={directoryUrl(group, page - 1)}>Previous page</Link>}
          {data?.more && <Link href={directoryUrl(group, page + 1)}>Next page</Link>}
        </nav>
      </section>
      <SiteFooter />
    </main>
  );
}
