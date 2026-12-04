import { cache } from "react";
import { comparisonGoals } from "@protostack/tower-engine";
import { createSupabaseServerClient } from "./supabase/server";
export const getComparisons = cache(async () => {
  const db = await createSupabaseServerClient();
  const r = await db?.rpc("comparison_catalog");
  const parsed = comparisonGoals.safeParse(r?.data);
  return parsed.success ? parsed.data : null;
});
