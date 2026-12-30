import { dailyReview, shiftDate } from "@protostack/outcomes-engine";
import type { PersonalTower } from "@protostack/tower-engine";

import { accessForReview, pilotSession, type Pilot } from "@/lib/whoop/session";
import { whoopSource } from "@/lib/whoop/provider";

async function practice(session: Pilot, tower: PersonalTower, from: string, through: string) {
  const { db } = session;
  const [records, blocks, starter] = await Promise.all([
    db
      .from("tower_checkins")
      .select("id")
      .eq("tower_id", tower.id)
      .gte("period_date", from)
      .lte("period_date", through),
    db
      .from("protocol_practice_checkins")
      .select("practice_date")
      .eq("tower_id", tower.id)
      .gte("practice_date", from)
      .lte("practice_date", through),
    db
      .from("starter_adherence")
      .select("status")
      .eq("tower_id", tower.id)
      .gte("period_start", from)
      .lte("period_start", through)
      .eq("status", "done"),
  ]);
  if (!records.data || !blocks.data || !starter.data) return null;
  const ids = records.data.map((row) => row.id);
  const marks = ids.length
    ? await db
        .from("tower_checkin_protocol_marks")
        .select("checkin_id")
        .in("checkin_id", ids)
        .eq("ran", true)
    : { data: [] };
  if (!marks.data) return null;
  return { marks: marks.data.length + starter.data.length, blocks: blocks.data.length };
}

export async function loadReview({ tower }: { tower: PersonalTower }) {
  const session = await pilotSession();
  const connection = session?.connection;
  if (!session || !connection) return null;
  const selected = connection.towers[tower.id];
  if (!selected) return { status: "unlinked" } as const;
  const today = new Date().toISOString().slice(0, 10);
  if (today > shiftDate(connection.started, 29)) return { status: "ended" } as const;
  const from = shiftDate(selected.since, -14);
  const weekStart = shiftDate(today, -6);
  const weekFrom = weekStart < selected.since ? selected.since : weekStart;
  try {
    const access = await accessForReview(session, connection);
    const [rows, activity] = await Promise.all([
      whoopSource(access).read(from, today, selected.measures),
      practice(session, tower, weekFrom, today),
    ]);
    const reviews = selected.measures.map((measure) => ({
      measure,
      review: dailyReview(rows, measure, selected.since, today),
    }));
    return { status: "ready", reviews, activity, selected, weekFrom, today, from } as const;
  } catch {
    return { status: "unavailable" } as const;
  }
}
