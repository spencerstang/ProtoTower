import { anonymousDatabase, readSmallBody } from "@/lib/oauth";
import { sendDelivery } from "@/lib/assistant-events";
export async function POST(request: Request) {
  const raw = await readSmallBody(request, 180);
  let ticket: unknown;
  try {
    const input: unknown = JSON.parse(raw ?? "");
    if (input && typeof input === "object" && "ticket" in input) ticket = input.ticket;
  } catch {
    return new Response(null, { status: 404 });
  }
  if (typeof ticket !== "string" || !/^[a-f0-9]{64}$/.test(ticket))
    return new Response(null, { status: 404 });
  const db = anonymousDatabase();
  if (!db) return new Response(null, { status: 503 });
  const claim = await db.rpc("agent_event_dispatch", { ticket, op: "claim" });
  if (claim.error || !claim.data) return new Response(null, { status: 404 });
  const accepted = await sendDelivery(claim.data);
  const done = await db.rpc("agent_event_dispatch", { ticket, op: "complete", accepted });
  return new Response(null, { status: done.error || !accepted ? 503 : 204 });
}
