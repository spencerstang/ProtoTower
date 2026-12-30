"use server";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { towerIdSchema } from "@protostack/tower-engine";
import { disconnect, pilotSession } from "@/lib/whoop/session";
import { choices, seal } from "@/lib/whoop/vault";
import { authorize } from "@/lib/whoop/provider";
import { createServerPersonalTowerRepository } from "@/lib/personal-towers";

async function current() {
  const session = await pilotSession();
  if (!session || (await headers()).get("origin") !== session.config.origin) return null;
  return session;
}
export async function startConnection(form: FormData) {
  const session = await current();
  if (!session || session.connection || form.get("consent") !== "yes") return null;
  const nonce = crypto.randomUUID();
  const state = seal(session.config.key, session.owner, "state", {
    nonce,
    version: session.version,
    until: Date.now() + 600000,
  });
  (await cookies()).set("__Host-pt-whoop", state, {
    secure: true,
    httpOnly: true,
    path: "/",
    sameSite: "lax",
    maxAge: 600,
  });
  return authorize(session.config, nonce);
}
export async function changeConnection(form: FormData) {
  let status = "failed";
  try {
    const session = await current();
    const connection = session?.connection;
    if (session && connection && form.get("version") === session.version) {
      const action = form.get("intent");
      if (action === "disconnect") {
        status = (await disconnect(session, connection)) ? "removed" : "revoke";
      } else if (action === "save" || action === "unlink") {
        const id = towerIdSchema.parse(form.get("tower"));
        const towers = { ...connection.towers };
        if (action === "unlink") {
          delete towers[id];
        } else {
          const tower = await (await createServerPersonalTowerRepository()).findById(id);
          if (tower.status !== "available" || !tower.value) throw new Error("Tower unavailable");
          towers[id] = {
            measures: choices.parse(form.getAll("measure")),
            revision: towers[id]?.revision ?? tower.value.revision,
            since: towers[id]?.since ?? new Date().toISOString().slice(0, 10),
          };
        }
        await session.update(async () => ({ ...connection, towers }));
        status = "saved";
      }
    }
  } catch {
    status = "failed";
  }
  redirect("/account/whoop?status=" + status);
}
