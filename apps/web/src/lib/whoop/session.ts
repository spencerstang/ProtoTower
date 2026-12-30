import { createSupabaseServerClient } from "../supabase/server";
import { connectionSchema, pilotConfig, seal, unseal, type Connection } from "./vault";
import { exchange, revoke } from "./provider";
import { z } from "zod";

const enrollment = z.object({ version: z.uuid(), envelope: z.string().max(16384) });
export async function pilotSession() {
  const config = pilotConfig();
  if (!config) return null;
  try {
    const db = await createSupabaseServerClient();
    if (!db) return null;
    const {
      data: { user },
      error,
    } = await db.auth.getUser();
    if (error || !user) return null;
    const row = await db.rpc("read_wearable_trial").maybeSingle();
    if (row.error || !row.data) return null;
    const { version, envelope } = enrollment.parse(row.data);
    const owner = user.id;
    const connection = envelope
      ? connectionSchema.parse(unseal(config.key, owner, "connection", envelope))
      : null;
    const update = async (change: () => Promise<Connection | null>) => {
      const lease = await db.rpc("claim_wearable_trial", { expected: version });
      if (lease.error || !lease.data) throw new Error("Connection busy");
      const next = await change();
      const sealed = next
        ? seal(config.key, owner, "connection", connectionSchema.parse(next))
        : "";
      const saved = await db.rpc("finish_wearable_trial", { expected: lease.data, sealed });
      if (saved.error || !saved.data) throw new Error("Connection changed");
      return next;
    };
    return { owner, config, db, version, connection, update };
  } catch {
    return null;
  }
}
export type Pilot = NonNullable<Awaited<ReturnType<typeof pilotSession>>>;
export async function accessForReview(session: Pilot, connection: Connection) {
  if (connection.grant.expires > Date.now() + 60000) return connection.grant.access;
  const result = await session.update(async () => ({
    ...connection,
    grant: await exchange(session.config, { refresh: connection.grant.refresh }),
  }));
  if (!result) throw new Error("Connection unavailable");
  return result.grant.access;
}
export async function disconnect(session: Pilot, connection: Connection) {
  let revoked = false;
  await session.update(async () => {
    try {
      const grant =
        connection.grant.expires <= Date.now() + 10000
          ? await exchange(session.config, { refresh: connection.grant.refresh })
          : connection.grant;
      await revoke(grant.access);
      revoked = true;
    } catch {
      // Always erase local credentials even if the provider cannot confirm revocation.
    }
    return null;
  });
  return revoked;
}
