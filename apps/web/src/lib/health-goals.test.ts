import { expect, it } from "vitest";
import { healthGoals, featuredSetupPath, setupTowers } from "./featured-towers";
import { parseAuthReturnPath } from "./auth-return";
it("offers two distinct stacks with comparable outcomes for each health goal", () => {
  expect(healthGoals).toHaveLength(3);
  expect(new Set(setupTowers.map((t) => t.slug)).size).toBe(setupTowers.length);
  for (const { towers } of healthGoals) {
    expect(towers).toHaveLength(2);
    expect(towers[0]?.protocols[1]).not.toEqual(towers[1]?.protocols[1]);
    for (const tower of towers) {
      expect(new Set(tower.protocols.map((p) => p.title)).size).toBe(2);
      expect(tower.measures).toEqual(towers[0]?.measures);
      expect(tower.numeric).toEqual(towers[0]?.numeric);
      const path = featuredSetupPath(tower.slug);
      expect(parseAuthReturnPath(path)).toBe(path);
    }
  }
  expect(parseAuthReturnPath(featuredSetupPath("unknown-health"))).toBeNull();
});
