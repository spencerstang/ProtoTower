import {
  publicEditionSchema,
  publicSummarySchema,
  type TowerCategory,
} from "@protostack/tower-engine";
import { createSupabaseServerClient } from "./supabase/server";

export async function browsePublicTowers(group: TowerCategory | null, page: number) {
  const db = await createSupabaseServerClient();
  if (!db) return null;
  let query = db
    .from("public_tower_editions")
    .select("id,title,category,byline")
    .order("published_at", { ascending: false })
    .order("id");
  if (group) query = query.eq("category", group);
  const size = 24;
  const result = await query.range(page * size, page * size + size);
  const parsed = publicSummarySchema.array().safeParse(result.data);
  return result.error || !parsed.success
    ? null
    : { towers: parsed.data.slice(0, size), more: parsed.data.length > size };
}

export async function getPublicTower(id: string) {
  const db = await createSupabaseServerClient();
  if (!db) throw new Error("Public towers are temporarily unavailable.");
  const { data, error } = await db
    .from("public_tower_editions")
    .select("id,title,category,byline,protocols,measures")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error("Public towers are temporarily unavailable.");
  return data ? publicEditionSchema.parse(data) : null;
}
