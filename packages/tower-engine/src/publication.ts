import { z } from "zod";

export const categorySchema = z.enum(["health", "relationships", "money", "skills"]);
export type TowerCategory = z.infer<typeof categorySchema>;
export const categoryLabels: Record<TowerCategory, string> = {
  health: "Health",
  relationships: "Relationships",
  money: "Money",
  skills: "Skills",
};

export const publicPreviewSchema = z.object({
  title: z.string(),
  protocols: z.array(z.object({ title: z.string(), howTo: z.string() })),
  measures: z.array(z.string()),
});
export const publicSummarySchema = z.object({
  id: z.uuid(),
  title: z.string(),
  category: categorySchema,
  byline: z.string().nullable(),
});
export const publicEditionSchema = publicSummarySchema.extend(publicPreviewSchema.shape);
export type PublicPreview = z.infer<typeof publicPreviewSchema>;
