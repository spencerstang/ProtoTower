import { Suspense } from "react";
import { WearableReview } from "@/components/wearable-review";
import { ComparisonReport } from "@/components/comparison-report";
import { TowerPublicationPanel } from "@/components/tower-publication-panel";
import { LibraryBlockNoteForm } from "@/components/library-block-note-form";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { StarterTowerPanel } from "@/components/starter-tower-panel";
import { TowerProductPanel, type TowerCheckInView } from "@/components/tower-product-panel";
import { getComparisons } from "@/lib/comparisons";
import { loadStarterSurface } from "@/lib/starter-surface";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { signInPath } from "@/lib/auth-return";
import { getVerifiedPrincipal } from "@/lib/auth";
import { createServerPersonalTowerRepository } from "@/lib/personal-towers";
import { createServerPracticeCheckInRepository } from "@/lib/practice-checkins";
import { createServerProtocolCatalogRepository } from "@/lib/protocol-catalog";
import { listMeasurementHistory, createServerTowerCheckInRepository } from "@/lib/tower-checkins";
import { clipPlainLine } from "@/lib/tower-setup-form";
import { isFeatureEnabled } from "@protostack/configuration";
import {
  currentTowerPeriod,
  parsePracticeDate,
  practiceDateWindow,
  utcCalendarDate,
  type PracticeCheckIn,
  type PracticeQueryResult,
} from "@protostack/tracking-engine";
import {
  maximumItemsPerTower,
  protocolStack,
  suggestedProtocolSlugs,
  towerIdSchema,
} from "@protostack/tower-engine";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  addTowerItemAction,
  deleteTower,
  moveTowerItemDown,
  moveTowerItemUp,
  removeTowerItemAction,
  renameTower,
  setPracticeCheckIn,
} from "../actions";

const errorMessages = {
  variant: "Could not create the variant. Check its name and try again.",
  "variant-limit": "Your account has reached its twelve-tower limit.",
  comparison: "Could not save your result. Check the follow-up date and try again.",
  invitation: "Could not update the invitation. Check the email and confirmation, then try again.",
  publication: "Choose a group and review the tower before publishing.",
  invalid: "That change was invalid. Refresh the page and try again.",
  "protocol-note-invalid": "The protocol note could not be saved. Review the note and try again.",
  "practice-invalid": "That practice date or request was invalid. Review the date and try again.",
  "practice-not-found":
    "That private practice target is unavailable. Refresh the tower before trying again.",
  "practice-unavailable": "Private practice history is temporarily unavailable. Try again shortly.",
  stale: "This tower changed in another request. Review the latest version before trying again.",
  unavailable: "Your change could not be completed right now. Try again shortly.",
  protocols: "Keep at least one protocol.",
  final: "Keep at least one final outcome.",
  dates: "Add at least one specific date, or choose another rhythm.",
  "checkin-closed": "This check-in period is closed.",
  "checkin-invalid": "Review the check-in values and try again.",
  "checkin-unavailable": "Check-in is temporarily unavailable.",
  "adherence-invalid": "Choose a practice answer for each protocol, then save again.",
  "outcome-invalid":
    "The outcome note could not be saved. Use a short plain-text note, or leave it blank to skip.",
} as const;

const statusMessages = {
  "measure-added": "Optional measure added.",
  "correction-requested": "Typo fix submitted for admin review.",
  variant: "Private variant created.",
  comparison: "Comparison result saved.",
  published: "Your tower is public.",
  unpublished: "Your tower is private.",
  invitation: "Private invitation updated.",
  "group-saved": "Tower updated.",
  "protocol-note-saved": "My version saved.",
  "practice-recorded": "Practice recorded.",
  "practice-undone": "Practice record removed.",
  saved: "Tower saved.",
  "checked-in": "Check-in saved.",
  "adherence-saved": "Practice for this week was saved.",
  "outcome-saved": "Outcome for this week was saved.",
} as const;

function formatPracticeDate(value: string): string {
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "long",
    timeZone: "UTC",
  }).format(new Date(`${value}T00:00:00.000Z`));
}

export default async function TowerDetailPage(props: {
  params: Promise<{ towerId: string }>;
  searchParams: Promise<Readonly<Record<string, string | string[] | undefined>>>;
}) {
  const { towerId: rawTowerId } = await props.params;
  const parsedId = towerIdSchema.safeParse(rawTowerId);
  if (!parsedId.success) notFound();

  const principal = await getVerifiedPrincipal();
  if (principal.status === "available" && principal.principal.kind === "anonymous") {
    redirect(signInPath(`/towers/${parsedId.data}`));
  }
  const searchParams = await props.searchParams;
  const error = typeof searchParams["error"] === "string" ? searchParams["error"] : null;
  const status = typeof searchParams["status"] === "string" ? searchParams["status"] : null;
  const repository = await createServerPersonalTowerRepository();
  const towerResult =
    principal.status === "available"
      ? await repository.findById(parsedId.data)
      : { status: "unavailable" as const };
  if (towerResult.status === "unavailable") {
    return (
      <main id="main-content">
        <SiteHeader status="Private towers" />
        <section className="tower-shell">
          <div className="state-card" role="status">
            <h1>Your tower is temporarily unavailable</h1>
            <p>The public catalog remains available. Try again shortly.</p>
          </div>
        </section>
        <SiteFooter />
      </main>
    );
  }

  const tower = towerResult.value;
  if (!tower) notFound();
  const stack = protocolStack(tower);
  const practiceEnabled = isFeatureEnabled("protocolTracking");
  const practiceReference = new Date();
  const practiceRange = practiceDateWindow(practiceReference);
  const defaultPracticeDate = parsePracticeDate(practiceReference.toISOString().slice(0, 10));
  const catalogPromise = createServerProtocolCatalogRepository().listPublished();
  const practicePromise: Promise<PracticeQueryResult<readonly PracticeCheckIn[]>> = practiceEnabled
    ? createServerPracticeCheckInRepository().then((practiceRepository) =>
        practiceRepository.listRecent(tower.id, practiceRange),
      )
    : Promise.resolve({ status: "available", value: [] });
  const [catalog, practiceHistory, policy] = await Promise.all([
    catalogPromise,
    practicePromise,
    createSupabaseServerClient().then((db) => db?.rpc("tower_edit_policy", { tid: tower.id })),
  ]);
  const rule =
    policy?.data && typeof policy.data === "object" && !Array.isArray(policy.data)
      ? policy.data
      : null;
  const locked = rule?.["locked"] === true;
  const protocols = catalog.status === "available" ? catalog.value : [];
  const manuallyConfiguredUnmatched =
    tower.starterMatchKey === "unmatched" &&
    tower.protocols.length > 0 &&
    tower.metrics.some((metric) => metric.kind === "final");
  const starter = tower.starterMatchKey !== null && !manuallyConfiguredUnmatched;
  const starterClient = starter ? await createSupabaseServerClient() : null;
  const starterSurface =
    starter && starterClient ? await loadStarterSurface(starterClient, tower, protocols) : null;
  const exactProtocol = (protocolId: string, version: number) =>
    protocols.find((protocol) => protocol.id === protocolId && protocol.version === version);
  const goals = starter || !protocols.length ? [] : await getComparisons();
  const suggestions = suggestedProtocolSlugs(tower, goals ?? []);
  const usedSources = new Set<string>(tower.items.map((item) => item.protocolId));
  for (const protocol of tower.protocols) {
    if (protocol.sourceProtocolId) usedSources.add(protocol.sourceProtocolId);
  }
  const availableProtocols = protocols.filter(
    (protocol) => suggestions.has(protocol.slug) && !usedSources.has(protocol.id),
  );
  const setupReady =
    tower.protocols.length > 0 && tower.metrics.some((metric) => metric.kind === "final");
  const outcomesEnabled = isFeatureEnabled("outcomes");
  const starters = availableProtocols.map((protocol) => ({
    id: protocol.id,
    version: protocol.version,
    title: protocol.title,
    howTo: clipPlainLine(protocol.summary),
  }));
  const today = utcCalendarDate(new Date());
  const period = currentTowerPeriod({
    cadence: tower.cadence,
    customDates: tower.customDates,
    anchorDate: utcCalendarDate(new Date(tower.createdAt)),
    today,
  });
  let checkIn: TowerCheckInView = period
    ? { status: "open", period, record: null }
    : { status: "closed" };
  if (setupReady && outcomesEnabled && practiceEnabled && period) {
    const stored = await (
      await createServerTowerCheckInRepository()
    ).findForPeriod(tower.id, period);
    checkIn =
      stored === "unavailable"
        ? { status: "unavailable" }
        : { status: "open", period, record: stored };
  }

  const measurements = tower.metrics.length ? await listMeasurementHistory(tower.id) : [];

  return (
    <main id="main-content">
      <SiteHeader status="Private tower" />
      <section className="tower-shell" aria-labelledby="tower-heading">
        <Link className="back-link" href="/towers">
          ← All towers
        </Link>
        <div className="tower-builder-heading">
          <div>
            <p className="eyebrow">
              {stack.isDraft ? "Tower draft" : starter ? "Starter tower" : "Goal-specific tower"}
            </p>
            <h1 id="tower-heading">{tower.title}</h1>
            {stack.isDraft && (
              <p>Stack at least two protocols for this goal to complete your tower.</p>
            )}
            <Link href="/account/assistant">Connect my assistant</Link>
            {tower.items.length > 0 && !starter ? (
              <p>
                {tower.items.length} of {maximumItemsPerTower} protocol blocks
              </p>
            ) : null}
          </div>
          <form action={deleteTower} className="danger-form">
            <input type="hidden" name="towerId" value={tower.id} />
            <input type="hidden" name="revision" value={tower.revision} />
            <button className="danger-action" type="submit">
              Delete tower
            </button>
          </form>
        </div>

        <Suspense fallback={null}>
          <WearableReview tower={tower} />
        </Suspense>
        {status && status in statusMessages ? (
          <p className="notice" role="status">
            {statusMessages[status as keyof typeof statusMessages]}
          </p>
        ) : null}
        {error && error in errorMessages ? (
          <p className="notice notice-error" role="alert">
            {errorMessages[error as keyof typeof errorMessages]}
          </p>
        ) : null}

        <ComparisonReport id={tower.id} />
        <TowerPublicationPanel tower={tower} rule={rule} />
        {starter ? (
          starterSurface ? (
            <StarterTowerPanel tower={tower} surface={starterSurface} catalog={protocols} />
          ) : (
            <div className="state-card" role="status">
              <h2>This starter tower is temporarily unavailable</h2>
              <p>Your saved tower has not changed. Try again shortly.</p>
            </div>
          )
        ) : tower.protocols.length === 0 && tower.metrics.length === 0 ? (
          <div className="state-card">
            <h2>Finish this tower</h2>
            <p>
              Stack 2–20 protocols and add one final outcome. Weekly and private are already
              selected.
            </p>
            <Link className="primary-action" href={`/towers/${tower.id}/setup`}>
              Finish tower setup
            </Link>
          </div>
        ) : outcomesEnabled ? (
          <TowerProductPanel
            locked={locked}
            tower={tower}
            checkIn={setupReady ? checkIn : { status: "incomplete" }}
            starters={starters}
            catalogUnavailable={catalog.status === "unavailable"}
            measurements={measurements}
          />
        ) : null}

        {!locked && (
          <form action={renameTower} className="inline-form tower-rename">
            <input type="hidden" name="towerId" value={tower.id} />
            <input type="hidden" name="revision" value={tower.revision} />
            <label htmlFor="title">Tower name</label>
            <input id="title" name="title" defaultValue={tower.title} maxLength={80} required />
            <button className="secondary-action" type="submit">
              Rename
            </button>
          </form>
        )}

        {starter ? null : (
          <>
            {tower.items.length > 0 || tower.protocols.length === 0 ? (
              <section className="tower-levels" aria-labelledby="tower-levels-heading">
                <div className="section-heading compact-heading">
                  <div>
                    <p className="eyebrow">Ordered foundation</p>
                    <h2 id="tower-levels-heading">
                      {tower.protocols.length ? "Dated practice blocks" : "Tower blocks"}
                    </h2>
                  </div>
                </div>
                {tower.items.length === 0 ? (
                  <div className="state-card tower-empty">
                    <h3>This tower has no blocks yet.</h3>
                    <p>
                      Add a published protocol below. Saving a protocol here does not track
                      completion.
                    </p>
                  </div>
                ) : (
                  <ol className="tower-item-list">
                    {tower.items.map((item, index) => {
                      const protocol = exactProtocol(item.protocolId, item.protocolVersion);
                      return (
                        <li key={item.protocolId}>
                          <div>
                            <span className="tower-position">Level {item.position}</span>
                            <h3>{protocol?.title ?? "Unavailable protocol version"}</h3>
                            <p>
                              {protocol
                                ? `${protocol.summary} · Pinned version ${item.protocolVersion}`
                                : `Pinned version ${item.protocolVersion} is retained without exposing retired content.`}
                            </p>
                            <LibraryBlockNoteForm
                              tower={tower}
                              item={item}
                              title={protocol?.title ?? `level ${item.position}`}
                            />
                            {practiceEnabled ? (
                              <form action={setPracticeCheckIn} className="practice-record-form">
                                <input type="hidden" name="towerId" value={tower.id} />
                                <input type="hidden" name="protocolId" value={item.protocolId} />
                                <input
                                  type="hidden"
                                  name="protocolVersion"
                                  value={item.protocolVersion}
                                />
                                <input type="hidden" name="recorded" value="true" />
                                <label htmlFor={`practice-date-${item.protocolId}`}>
                                  Practice date for {protocol?.title ?? `level ${item.position}`}
                                </label>
                                <input
                                  id={`practice-date-${item.protocolId}`}
                                  name="practiceDate"
                                  type="date"
                                  min={practiceRange.from}
                                  max={practiceRange.to}
                                  defaultValue={defaultPracticeDate}
                                  required
                                />
                                <button
                                  className="secondary-action"
                                  type="submit"
                                  aria-label={`Record ${protocol?.title ?? "protocol"} as practiced`}
                                >
                                  Practiced
                                </button>
                              </form>
                            ) : null}
                          </div>
                          <div className="item-actions">
                            {!locked && (
                              <>
                                <form action={moveTowerItemUp}>
                                  <input type="hidden" name="towerId" value={tower.id} />
                                  <input type="hidden" name="revision" value={tower.revision} />
                                  <input type="hidden" name="protocolId" value={item.protocolId} />
                                  <button
                                    type="submit"
                                    disabled={index === 0}
                                    aria-label={`Move ${protocol?.title ?? "protocol"} up`}
                                  >
                                    ↑
                                  </button>
                                </form>
                                <form action={moveTowerItemDown}>
                                  <input type="hidden" name="towerId" value={tower.id} />
                                  <input type="hidden" name="revision" value={tower.revision} />
                                  <input type="hidden" name="protocolId" value={item.protocolId} />
                                  <button
                                    type="submit"
                                    disabled={index === tower.items.length - 1}
                                    aria-label={`Move ${protocol?.title ?? "protocol"} down`}
                                  >
                                    ↓
                                  </button>
                                </form>
                                <form action={removeTowerItemAction}>
                                  <input type="hidden" name="towerId" value={tower.id} />
                                  <input type="hidden" name="revision" value={tower.revision} />
                                  <input type="hidden" name="protocolId" value={item.protocolId} />
                                  <button type="submit">Remove</button>
                                </form>
                              </>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                )}
              </section>
            ) : null}

            {practiceEnabled &&
            (tower.protocols.length === 0 ||
              tower.items.length > 0 ||
              (practiceHistory.status === "available" && practiceHistory.value.length > 0)) ? (
              <section className="practice-history" aria-labelledby="practice-history-heading">
                <div className="section-heading compact-heading">
                  <div>
                    <p className="eyebrow">Private recent history</p>
                    <h2 id="practice-history-heading">Recorded practice</h2>
                    <p>
                      A check-in records only what you chose to enter. It is not proof of
                      completion, benefit, or a health outcome.
                    </p>
                  </div>
                </div>
                {practiceHistory.status === "unavailable" ? (
                  <div className="state-card practice-state" role="status">
                    <h3>Private practice history is temporarily unavailable</h3>
                    <p>Your tower and the public catalog remain available.</p>
                  </div>
                ) : practiceHistory.value.length === 0 ? (
                  <div className="state-card practice-state">
                    <h3>No recent practice recorded</h3>
                    <p>Use a Practiced button above to add a private calendar-date check-in.</p>
                  </div>
                ) : (
                  <ul className="practice-history-list">
                    {practiceHistory.value.map((checkIn) => {
                      const protocol = exactProtocol(checkIn.protocolId, checkIn.protocolVersion);
                      const isCurrentBlock = tower.items.some(
                        (item) =>
                          item.protocolId === checkIn.protocolId &&
                          item.protocolVersion === checkIn.protocolVersion,
                      );
                      const formattedDate = formatPracticeDate(checkIn.practiceDate);
                      return (
                        <li
                          key={`${checkIn.protocolId}:${checkIn.protocolVersion}:${checkIn.practiceDate}`}
                        >
                          <div>
                            <span className="tower-position">
                              {isCurrentBlock
                                ? "Current tower block"
                                : "Removed from current tower"}
                            </span>
                            <h3>{protocol?.title ?? "Unavailable protocol version"}</h3>
                            <p>
                              Pinned version {checkIn.protocolVersion} ·{" "}
                              <time dateTime={checkIn.practiceDate}>{formattedDate}</time>
                            </p>
                          </div>
                          <form action={setPracticeCheckIn}>
                            <input type="hidden" name="towerId" value={tower.id} />
                            <input type="hidden" name="protocolId" value={checkIn.protocolId} />
                            <input
                              type="hidden"
                              name="protocolVersion"
                              value={checkIn.protocolVersion}
                            />
                            <input type="hidden" name="practiceDate" value={checkIn.practiceDate} />
                            <input type="hidden" name="recorded" value="false" />
                            <button
                              className="secondary-action"
                              type="submit"
                              aria-label={`Undo ${protocol?.title ?? "protocol"} practice on ${formattedDate}`}
                            >
                              Undo
                            </button>
                          </form>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            ) : null}

            <section className="tower-catalog" aria-labelledby="tower-catalog-heading">
              <p className="eyebrow">For this goal</p>
              <h2 id="tower-catalog-heading">Add a protocol block</h2>
              {catalog.status === "unavailable" ? (
                <div className="state-card" role="status">
                  <h3>The catalog is temporarily unavailable</h3>
                  <p>Your saved tower has not changed.</p>
                </div>
              ) : availableProtocols.length === 0 ? (
                <p>No additional library protocols match this goal.</p>
              ) : (
                <ul className="add-protocol-list">
                  {availableProtocols.map((protocol) => (
                    <li key={protocol.id}>
                      <div>
                        <h3>{protocol.title}</h3>
                        <p>{protocol.summary}</p>
                        <small>Current published version {protocol.version}</small>
                      </div>
                      {!locked && (
                        <form action={addTowerItemAction}>
                          <input type="hidden" name="towerId" value={tower.id} />
                          <input type="hidden" name="revision" value={tower.revision} />
                          <input type="hidden" name="protocolId" value={protocol.id} />
                          <button
                            className="secondary-action"
                            type="submit"
                            disabled={tower.items.length >= maximumItemsPerTower}
                          >
                            Add to {tower.title}
                          </button>
                        </form>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </>
        )}
      </section>
      <SiteFooter />
    </main>
  );
}
