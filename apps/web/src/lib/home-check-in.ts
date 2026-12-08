import { isFeatureEnabled } from "@protostack/configuration";
import { openHomeCheckIns, utcCalendarDate } from "@protostack/tracking-engine";
import { getVerifiedPrincipal } from "./auth";
import { createPersonalTowerRepository } from "./personal-towers";
import { createSupabaseServerClient } from "./supabase/server";

export async function getHomeCheckIn() {
  const principal = await getVerifiedPrincipal();
  if (principal.status !== "available" || principal.principal.kind !== "authenticated") return null;
  const db = await createSupabaseServerClient();
  if (!db) return null;
  const towers = await createPersonalTowerRepository(db).list();
  if (towers.status !== "available") return null;
  const open = openHomeCheckIns(
    towers.value,
    utcCalendarDate(new Date()),
    isFeatureEnabled("outcomes") && isFeatureEnabled("protocolTracking"),
  );
  if (!open.length) return null;
  const configured = open.filter((item) => !item.starter);
  const starters = open.filter((item) => item.starter);
  const [configuredHistory, starterHistory] = await Promise.all([
    configured.length
      ? db
          .from("tower_checkins")
          .select("tower_id,period_date")
          .in(
            "tower_id",
            configured.map((item) => item.id),
          )
          .in(
            "period_date",
            configured.map((item) => item.period),
          )
      : { data: [], error: null },
    starters.length
      ? db
          .from("starter_outcome_readings")
          .select("tower_id,period_start")
          .in(
            "tower_id",
            starters.map((item) => item.id),
          )
          .eq("period_start", starters[0]?.period ?? "")
      : { data: [], error: null },
  ]);
  const next = open.find((item) =>
    item.starter
      ? !starterHistory.error &&
        !starterHistory.data?.some(
          (row) => row.tower_id === item.id && row.period_start === item.period,
        )
      : !configuredHistory.error &&
        !configuredHistory.data?.some(
          (row) => row.tower_id === item.id && row.period_date === item.period,
        ),
  );
  return next
    ? {
        title: next.title,
        href: `/towers/${next.id}#${next.starter ? "starter-outcome" : "check-in-heading"}`,
      }
    : null;
}
