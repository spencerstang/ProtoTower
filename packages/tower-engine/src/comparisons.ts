import { z } from "zod";
import { categorySchema } from "./publication";
const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const block = z.object({ slug, title: z.string(), steps: z.string() });
const count = z.int().nonnegative();
export const comparisonGoals = z.array(
  z.object({
    slug,
    title: z.string(),
    category: categorySchema,
    question: z.string(),
    measure: z.string(),
    deadline: z.string(),
    days: count,
    shared: block,
    arms: z
      .array(
        block.extend({
          result: z.string(),
          prior: z.number().min(0).max(1).nullable(),
          counts: z.object({
            started: count,
            reported: count,
            adapted: count,
            met: count,
            partial: count,
            missed: count,
            stopped: count,
          }),
        }),
      )
      .length(2),
    source: z.object({ title: z.string(), authors: z.string(), url: z.url(), locator: z.string() }),
    context: z.string(),
  }),
);
export const comparisonAttempt = z.object({
  goal: slug,
  title: z.string(),
  arm: slug,
  due: z.iso.date(),
  outcome: z.enum(["met", "partial", "missed", "stopped"]).nullable(),
  measure: z.string(),
  adapted: z.boolean(),
  declaredChange: z.boolean(),
});

export const protocolFeedback = z.object({
  goal: slug,
  title: z.string(),
  eligible: z.boolean(),
  members: count,
  average: z.number().nullable(),
  mine: z.number().nullable(),
});
