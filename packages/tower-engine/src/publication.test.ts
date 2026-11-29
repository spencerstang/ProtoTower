import { describe, expect, it } from "vitest";
import { categorySchema, publicPreviewSchema } from "./publication";

describe("public tower previews", () => {
  it("accepts the four supported groups", () => {
    expect(categorySchema.options).toEqual(["health", "relationships", "money", "skills"]);
    expect(categorySchema.safeParse("misc").success).toBe(false);
  });
  it("returns only the public plan fields", () => {
    const plan = { title: "Practice", protocols: [], measures: [] };
    expect(publicPreviewSchema.parse({ ...plan, ownerNotes: "private" })).toEqual(plan);
    expect(publicPreviewSchema.safeParse({ ...plan, protocols: ["invalid"] }).success).toBe(false);
  });
});
