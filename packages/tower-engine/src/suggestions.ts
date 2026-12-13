import type { TowerCategory } from "./publication";

type Block = Readonly<{ slug: string; title: string }>;
type Goal = Readonly<{
  slug: string;
  title: string;
  category: TowerCategory;
  shared: Block;
  arms: readonly Block[];
}>;

const sleep = [
  "huberman-daily-sleep-wake-blueprint",
  "johnson-pre-sleep-rhr-routine",
  "evening-wind-down",
  "morning-light-routine",
];
const exercise = ["attia-centenarian-decathlon", "desk-movement-breaks"];
const heat = ["patrick-sauna-heat-exposure"];

const topics: readonly [RegExp, TowerCategory, string, readonly string[]][] = [
  [/\b(sleep\w*|bedtime|insomnia|circadian|wake up)\b/i, "health", "", sleep],
  [/\b(sauna|heat exposure)\b/i, "health", "", heat],
  [/\b(weight loss|lose weight|lose .*weight|weight goal)\b/i, "health", "lose-five-percent", []],
  [
    /\b(workouts?|work out|exercise|fitness|strength|marathon)\b/i,
    "health",
    "fit-in-one-workout",
    exercise,
  ],
  [/\b(remember|recall|learn)\b.*\bnames?\b/i, "skills", "remember-new-names", []],
  [/\b(save money|save \$\d+|savings)\b/i, "money", "save-ten-dollars-this-week", []],
  [/\b(dog|puppy)\b/i, "skills", "", []],
  [/\b(bike|bicycle|cycling)\b/i, "skills", "learn-to-ride-a-bike", []],
  [/\b(friends?|friendship)\b/i, "relationships", "reach-out-to-an-old-friend", []],
];

export function suggestedProtocolSlugs(
  tower: { title: string; category: TowerCategory | null },
  goals: readonly Goal[],
): Set<string> {
  const title = tower.title.trim().toLowerCase();
  const exact = goals.find(
    (goal) =>
      goal.title.toLowerCase() === title ||
      goal.arms.some((arm) => arm.title.toLowerCase() === title),
  );
  const topic = topics.find(([pattern]) => pattern.test(title));
  const inferred = exact?.category ?? topic?.[1];
  const category = tower.category ?? inferred;
  const selected = exact?.slug ?? topic?.[2];
  const matches = new Set<string>();
  if (!category || (inferred && inferred !== category)) return matches;

  for (const goal of goals) {
    if (goal.category !== category || (selected !== undefined && goal.slug !== selected)) continue;
    matches.add(goal.shared.slug);
    for (const arm of goal.arms) matches.add(arm.slug);
  }
  if (category === "health" && !exact) {
    const extras = topic ? topic[3] : [...sleep, ...exercise, ...heat];
    for (const slug of extras) matches.add(slug);
  }
  return matches;
}
