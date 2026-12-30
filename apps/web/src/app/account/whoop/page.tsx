import { SiteHeader, SiteFooter } from "@/components/site-chrome";
import { createServerPersonalTowerRepository } from "@/lib/personal-towers";
import { pilotSession } from "@/lib/whoop/session";
import { dailyMeasures, shiftDate, type DailyMeasure } from "@protostack/outcomes-engine";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Connect } from "./connect";
import { changeConnection } from "./actions";

export default async function WhoopPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const session = await pilotSession();
  if (!session) notFound();
  const connection = session.connection;
  const status = (await searchParams).status;
  const towers = connection ? await (await createServerPersonalTowerRepository()).list() : null;
  return (
    <main id="main-content">
      <SiteHeader status="Private account" />
      <section className="auth-shell">
        <Link href="/account">← Account</Link>
        <h1>WHOOP connection</h1>
        {status === "failed" && (
          <p role="alert">
            Could not save the change. Select at least one measure when linking a tower. If a
            connection was interrupted, try again in 30 seconds.
          </p>
        )}
        {status === "revoke" && (
          <p role="alert">
            Local credentials removed. We could not confirm revocation. Remove ProtoTower in WHOOP’s
            integration settings too.
          </p>
        )}
        {status === "removed" && !connection && <p role="status">Disconnected from WHOOP.</p>}
        {status === "saved" && <p role="status">Tower settings saved.</p>}
        {!connection ? (
          <Connect />
        ) : (
          <>
            <p>
              Connected · Review runs {connection.started} through{" "}
              {shiftDate(connection.started, 29)} (UTC). Disconnect at the end to erase the link and
              revoke access.
            </p>
            <p>
              Select the readings to show on each private tower. Saving a selection starts its
              baseline comparison. Changes to WHOOP readings appear when you reopen the tower.
            </p>
            {towers?.status === "available" ? (
              towers.value.length ? (
                towers.value.map((tower) => {
                  const selected = connection.towers[tower.id];
                  return (
                    <form className="wearable-card" action={changeConnection} key={tower.id}>
                      <input type="hidden" name="version" value={session.version} />
                      <input type="hidden" name="tower" value={tower.id} />
                      <fieldset>
                        <legend>{tower.title}</legend>
                        {(Object.keys(dailyMeasures) as DailyMeasure[]).map((key) => (
                          <label key={key}>
                            <input
                              type="checkbox"
                              name="measure"
                              value={key}
                              defaultChecked={selected?.measures.includes(key) ?? false}
                            />
                            {dailyMeasures[key].name} ({dailyMeasures[key].unit})
                          </label>
                        ))}
                      </fieldset>
                      <div className="hero-actions">
                        <button className="primary-action" name="intent" value="save">
                          {selected ? "Save measures" : "Link tower"}
                        </button>
                        {selected && (
                          <>
                            <button className="secondary-action" name="intent" value="unlink">
                              Unlink tower
                            </button>
                            <Link prefetch={false} href={"/towers/" + tower.id + "#wearable"}>
                              Review progress
                            </Link>
                          </>
                        )}
                      </div>
                    </form>
                  );
                })
              ) : (
                <Link href="/towers/new">Create a tower to track progress</Link>
              )
            ) : (
              <p>Towers are temporarily unavailable.</p>
            )}
            <form className="wearable-card" action={changeConnection}>
              <input type="hidden" name="version" value={session.version} />
              <p>
                Disconnecting removes the encrypted credentials and all WHOOP selections. Your
                manual check-ins remain.
              </p>
              <button className="secondary-action" name="intent" value="disconnect">
                Disconnect WHOOP
              </button>
            </form>
          </>
        )}
        <Link href="/privacy">Privacy and support</Link>
      </section>
      <SiteFooter />
    </main>
  );
}
