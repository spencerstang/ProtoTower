import { parsePersonalTower } from "@protostack/tower-engine";
import { expect, it } from "vitest";
import { openHomeCheckIns } from "./home-check-in";

const base = parsePersonalTower({
  id: "40000000-0000-4000-8000-000000000010",
  title: "Practice",
  revision: 0,
  items: [],
  createdAt: "2026-12-01T12:00:00Z",
  updatedAt: "2026-12-01T12:00:00Z",
});

it("uses the weekly outcome form for matched starters and skips unconfigured goals", () => {
  expect(
    openHomeCheckIns(
      [base, { ...base, starterMatchKey: "unmatched" }, { ...base, starterMatchKey: "sleep" }],
      "2026-12-06",
      false,
    ),
  ).toEqual([{ id: base.id, title: base.title, period: "2026-11-30", starter: true }]);
});

it("only includes configured check-ins on open dates with tracking available", () => {
  const configured = {
    ...base,
    cadence: "custom" as const,
    customDates: ["2026-12-06"],
    protocols: [
      {
        id: "40000000-0000-4000-8000-000000000012",
        title: "Read",
        howTo: "Read a chapter.",
        sourceProtocolId: null,
        sourceProtocolVersion: null,
        position: 1,
        personalNote: null,
      },
    ],
    metrics: [
      {
        id: "40000000-0000-4000-8000-000000000013",
        kind: "final" as const,
        shape: "percent" as const,
        label: "Recall",
        presetKey: null,
        unit: null,
        position: 1,
      },
    ],
  };
  expect(openHomeCheckIns([configured], "2026-12-05", true)).toEqual([]);
  expect(openHomeCheckIns([configured], "2026-12-06", false)).toEqual([]);
  expect(openHomeCheckIns([configured], "2026-12-06", true)).toEqual([
    { id: base.id, title: base.title, period: "2026-12-06", starter: false },
  ]);
});
