import { expect, it } from "vitest";
import { dailyReview, shiftDate } from "./daily-review";
it("uses separate baseline and trial dates and counts missing observations", () => {
  const rows = [
    { date: "2026-11-29", values: { sleep: 30 } },
    { date: "2026-11-30", values: { sleep: 360 } },
    { date: "2026-12-13", values: { sleep: 420 } },
    { date: "2026-12-14", values: { sleep: 90 } },
    { date: "2026-12-15", values: { sleep: 400 } },
    { date: "2026-12-21", values: { sleep: 440 } },
  ];
  const review = dailyReview(rows, "sleep", "2026-12-14", "2026-12-21");
  expect(review.baseline).toEqual({ mean: 390, count: 2, days: 14 });
  expect(review.week).toEqual({ mean: 420, count: 2, days: 7 });
  expect(review.change).toBe(30);
  expect(review.series[2]?.value).toBeNull();
});
it("does not infer a trend without a baseline", () => {
  const review = dailyReview(
    [{ date: "2024-02-29", values: { efficiency: 0 } }],
    "efficiency",
    "2024-02-29",
    "2024-03-01",
  );
  expect(review.week).toEqual({ mean: 0, count: 1, days: 2 });
  expect(review.change).toBeNull();
  expect(shiftDate("2024-03-01", -1)).toBe("2024-02-29");
});
