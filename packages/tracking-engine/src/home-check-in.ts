import type { PersonalTower } from "@protostack/tower-engine";
import { currentTowerPeriod, utcCalendarDate } from "./tower-checkin";

type CheckInTower = Pick<
  PersonalTower,
  | "id"
  | "title"
  | "createdAt"
  | "starterMatchKey"
  | "cadence"
  | "customDates"
  | "protocols"
  | "metrics"
>;

export function openHomeCheckIns(
  towers: readonly CheckInTower[],
  today: string,
  trackingEnabled: boolean,
) {
  return towers
    .flatMap((tower) => {
      const starter = tower.starterMatchKey !== null && tower.starterMatchKey !== "unmatched";
      if (
        !starter &&
        (!trackingEnabled ||
          !tower.protocols.length ||
          !tower.metrics.some((m) => m.kind === "final"))
      )
        return [];
      const period = currentTowerPeriod({
        cadence: starter ? "weekly" : tower.cadence,
        customDates: tower.customDates,
        anchorDate: utcCalendarDate(new Date(tower.createdAt)),
        today,
      });
      return period ? [{ id: tower.id, title: tower.title, period, starter }] : [];
    })
    .sort((a, b) => a.period.localeCompare(b.period));
}
