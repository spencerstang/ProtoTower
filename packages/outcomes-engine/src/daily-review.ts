export const dailyMeasures = {
  sleep: { name: "Time asleep", unit: "min" },
  efficiency: { name: "Sleep efficiency", unit: "%" },
  recovery: { name: "Recovery", unit: "%" },
  hrv: { name: "Heart rate variability (RMSSD)", unit: "ms" },
  resting: { name: "Resting heart rate", unit: "bpm" },
} as const;
export type DailyMeasure = keyof typeof dailyMeasures;
export type DailyObservation = Readonly<{
  date: string;
  values: Readonly<Partial<Record<DailyMeasure, number>>>;
}>;
export interface DailySource {
  read(
    from: string,
    through: string,
    measures: readonly DailyMeasure[],
  ): Promise<readonly DailyObservation[]>;
}

export function shiftDate(date: string, days: number) {
  const value = new Date(date + "T00:00:00Z");
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}

// Each calendar date contributes at most once. A missing observation never counts as zero.
export function dailyReview(
  rows: readonly DailyObservation[],
  measure: DailyMeasure,
  start: string,
  today: string,
) {
  const byDate = new Map(rows.map((row) => [row.date, row.values[measure]]));
  const dates = Array.from({ length: 44 }, (_, i) => shiftDate(start, i - 14)).filter(
    (date) => date <= today,
  );
  const series = dates.map((date) => ({ date, value: byDate.get(date) ?? null }));
  function summarize(points: typeof series) {
    const known = points.flatMap((point) => (point.value === null ? [] : [point.value]));
    return {
      mean: known.length ? known.reduce((a, b) => a + b, 0) / known.length : null,
      count: known.length,
      days: points.length,
    };
  }
  const baseline = summarize(series.slice(0, 14));
  const trial = series.slice(14);
  const week = summarize(trial.slice(-7));
  const change = week.mean !== null && baseline.mean !== null ? week.mean - baseline.mean : null;
  return { series, baseline, week, change };
}
