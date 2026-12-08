import type { TowerCadence, TowerCategory } from "@protostack/tower-engine";
import type { MetricPresetKey } from "@protostack/outcomes-engine";

export type FeaturedSetup = Readonly<{
  category: TowerCategory;
  cadence?: TowerCadence;
  title: string;
  outcome: string;
  protocols: readonly Readonly<{ title: string; howTo: string }>[];
  measures: Readonly<Partial<Record<MetricPresetKey, string>>>;
}>;

export const featuredTowers = [
  {
    slug: "remember-names",
    cadence: "daily",
    category: "skills",
    title: "Remember names after one introduction",
    protocols: [
      {
        title: "Make an association",
        howTo: "When you hear a name, connect its sound or meaning to something familiar.",
      },
      {
        title: "Practice recall",
        howTo:
          "Recall the name a moment later, then again after longer intervals. Check it if you get stuck.",
      },
    ],
    outcome: "The next day, record the percentage of new names you can recall without a prompt.",
    measures: { "percent-successful": "New names recalled the next day (%)" },
    result: "70%",
    resultLabel: "of names recalled in a lab study",
    context:
      "Students recalled 70% of names using both techniques and 45% with recall practice alone.",
    source: "Name-learning research review",
    href: "https://doi.org/10.1027/1016-9040/a000363",
  },
  {
    slug: "weight-goal",
    category: "health",
    title: "Lose 7% of my starting weight in six months",
    protocols: [
      {
        title: "Follow a coached eating plan",
        howTo: "Keep a food log and review it with your coach against your eating plan.",
      },
      {
        title: "Schedule physical activity",
        howTo: "Plan moderate activity across the week, working toward 150 minutes a week.",
      },
    ],
    outcome:
      "Record your starting weight and weekly weight in the same unit. At six months, check whether you reached your target.",
    measures: {
      "goal-complete": "Reached my six-month weight goal",
      weight: "Body weight (use the same unit each week)",
    },
    result: "49%",
    resultLabel: "reached the 7% weight-loss goal",
    context:
      "Among 1,017 adults with a follow-up weight in the coached Diabetes Prevention Program, 49% reached the goal by about 24 weeks.",
    source: "Diabetes Prevention Program study",
    href: "https://pubmed.ncbi.nlm.nih.gov/15483207/",
  },
  {
    slug: "dog-trick",
    category: "skills",
    title: "Teach my dog to play dead on cue",
    protocols: [
      {
        title: "Reward the position",
        howTo:
          "Start with your dog lying down. Reward them for settling comfortably onto their side.",
      },
      {
        title: "Teach the cue",
        howTo:
          "Pair the movement with a cue. Gradually fade the food lure and reward your dog after they respond.",
      },
    ],
    outcome:
      "Aim for four successes in five attempts: one cue, no visible treat. Record the percentage of successful attempts.",
    measures: { "percent-successful": "Successful responses in five attempts (%)" },
    result: "★☆☆",
    resultLabel: "Evidence · trainer guidance",
    context:
      "An American Kennel Club trainer demonstrates this trick. The guide gives no measured success rate.",
    source: "American Kennel Club guide",
    href: "https://www.akc.org/expert-advice/tricks/teach-your-dog-to-play-dead/",
  },
] as const satisfies readonly (FeaturedSetup & {
  slug: string;
  result: string;
  resultLabel: string;
  context: string;
  source: string;
  href: string;
})[];

export function featuredSetupPath(slug: (typeof featuredTowers)[number]["slug"]): string {
  return `/towers/new/detailed?featured=${slug}`;
}
