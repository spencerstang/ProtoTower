import { expect, test } from "vitest";
import { suggestedProtocolSlugs } from "./suggestions";

const goals = [
  {
    slug: "remember-new-names",
    title: "Remember new names",
    category: "skills",
    shared: { slug: "cards", title: "Photo cards" },
    arms: [{ slug: "recall", title: "Practice recall" }],
  },
  {
    slug: "cycling",
    title: "Learn to ride",
    category: "skills",
    shared: { slug: "balance", title: "Balance" },
    arms: [],
  },
] as const;

test("match comparison titles, arm titles and custom goals before the wider group", () => {
  for (const title of ["Remember new names", "Practice recall", "Recall names at work"]) {
    const matches = suggestedProtocolSlugs({ title, category: null }, goals);
    expect([...matches]).toEqual(["cards", "recall"]);
  }
});

test("a group limits suggestions even when the title conflicts", () => {
  const title = "Sleep better";
  expect(suggestedProtocolSlugs({ title, category: "skills" }, goals).size).toBe(0);
  expect([...suggestedProtocolSlugs({ title, category: "health" }, goals)]).toEqual([
    "huberman-daily-sleep-wake-blueprint",
    "johnson-pre-sleep-rhr-routine",
    "evening-wind-down",
    "morning-light-routine",
  ]);
});

test("only fall back to a known group", () => {
  const title = "My project";
  expect(suggestedProtocolSlugs({ title, category: null }, goals).size).toBe(0);
  expect([...suggestedProtocolSlugs({ title, category: "skills" }, goals)]).toEqual([
    "cards",
    "recall",
    "balance",
  ]);
});

test("custom savings titles select the money comparison without matching time savings", () => {
  const savings = {
    slug: "save-ten-dollars-this-week",
    title: "Set aside $10",
    category: "money",
    shared: { slug: "envelope", title: "Empty envelope" },
    arms: [{ slug: "remind", title: "Reminder" }],
  } as const;
  const catalog = [...goals, savings];
  expect([...suggestedProtocolSlugs({ title: "Save $10", category: null }, catalog)]).toEqual([
    "envelope",
    "remind",
  ]);
  expect(suggestedProtocolSlugs({ title: "Save 10 minutes", category: null }, catalog).size).toBe(
    0,
  );
  expect(suggestedProtocolSlugs({ title: "Save money", category: "health" }, catalog).size).toBe(0);
});
