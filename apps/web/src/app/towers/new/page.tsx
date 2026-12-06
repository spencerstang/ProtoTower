import { TowerGroupSelect } from "@/components/tower-group-select";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { createStarterTower } from "@/app/towers/starter-actions";
import { signInPath } from "@/lib/auth-return";
import { getVerifiedPrincipal } from "@/lib/auth";
import Link from "next/link";
import { readGoalDraft } from "@/lib/goal-draft";
import { redirect } from "next/navigation";

const startErrors = {
  invalid: "Use one line of plain text, up to 160 characters.",
  limit: "The twelve-tower limit has been reached.",
  unavailable: "Tower creation is temporarily unavailable.",
} as const;

export default async function NewTowerPage(props: {
  searchParams: Promise<Readonly<Record<string, string | string[] | undefined>>>;
}) {
  const principal = await getVerifiedPrincipal();
  if (principal.status === "available" && principal.principal.kind === "anonymous") {
    redirect(signInPath("/towers/new"));
  }
  const searchParams = await props.searchParams;
  const draft = await readGoalDraft();
  const errorCode = typeof searchParams["error"] === "string" ? searchParams["error"] : null;
  const error =
    errorCode && errorCode in startErrors
      ? startErrors[errorCode as keyof typeof startErrors]
      : null;

  return (
    <main id="main-content">
      <SiteHeader status="Private towers" />
      <section className="auth-shell" aria-labelledby="new-tower-heading">
        <Link className="back-link" href="/towers">
          ← All towers
        </Link>
        <h1 id="new-tower-heading">
          {draft ? "Save your goal" : "What would you like to improve?"}
        </h1>
        <p>Save your goal privately. Next, choose what you’ll try and how you’ll track progress.</p>
        {principal.status === "unavailable" ? (
          <div className="state-card" role="status">
            <h2>Tower creation is temporarily unavailable</h2>
            <p>Try again shortly.</p>
          </div>
        ) : (
          <form action={createStarterTower} className="stacked-form">
            <label htmlFor="intent">What would you like to accomplish?</label>
            <input
              id="intent"
              name="intent"
              maxLength={160}
              defaultValue={draft}
              required
              autoFocus
            />
            <p className="form-help">
              For goals like better sleep or more consistent workouts, you can start with a
              suggested plan.
            </p>
            <TowerGroupSelect />
            {error ? (
              <p className="form-error" role="alert">
                {error}
              </p>
            ) : null}
            <button className="primary-action" type="submit">
              {draft ? "Save my goal" : "Start"}
            </button>
          </form>
        )}
        <p>
          <Link href="/towers/new/detailed">Choose protocols yourself instead</Link>
        </p>
      </section>
      <SiteFooter />
    </main>
  );
}
