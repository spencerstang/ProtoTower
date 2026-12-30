import { afterEach, expect, it, vi } from "vitest";
import { randomBytes, randomUUID } from "node:crypto";
import { authorize, exchange, revoke, sleepObservations, whoopSource } from "./provider";
import { callbackCode, choices, pilotConfig, seal, unseal } from "./vault";
const id = randomUUID();
const sleep = {
  id,
  nap: false,
  score_state: "SCORED",
  end: "2026-12-19T23:00:00Z",
  timezone_offset: "+03:00",
  score: {
    stage_summary: {
      total_light_sleep_time_milli: 12000000,
      total_slow_wave_sleep_time_milli: 6000000,
      total_rem_sleep_time_milli: 6000000,
    },
    sleep_efficiency_percentage: 90,
  },
};
const recovery = {
  sleep_id: id,
  score_state: "SCORED",
  score: {
    user_calibrating: false,
    resting_heart_rate: 60,
    hrv_rmssd_milli: 43,
    recovery_score: 78,
  },
};
const client = { clientId: randomUUID(), secret: randomUUID(), origin: "https://example.test" };
afterEach(() => {
  vi.unstubAllGlobals();
});
it("requires explicit opt-in, valid secrets and a secure public URL", () => {
  const env = {
    WHOOP_CLIENT_ID: client.clientId,
    WHOOP_CLIENT_SECRET: client.secret,
    WHOOP_ENCRYPTION_KEY: randomBytes(32).toString("hex"),
    PUBLIC_APP_URL: client.origin,
  };
  expect(pilotConfig({ ...process.env, ...env, WHOOP_PILOT_ENABLED: "false" })).toBeNull();
  expect(
    pilotConfig({
      ...process.env,
      ...env,
      WHOOP_PILOT_ENABLED: "true",
      PUBLIC_APP_URL: "http://example.test",
    }),
  ).toBeNull();
  expect(pilotConfig({ ...process.env, ...env, WHOOP_PILOT_ENABLED: "true" })?.origin).toBe(
    client.origin,
  );
  expect(choices.safeParse(["resting", "resting"]).success).toBe(false);
  expect(choices.safeParse(["profile"]).success).toBe(false);
});
it("isolates state and credentials across owners and rejects tampering", () => {
  const key = randomBytes(32).toString("hex");
  const data = { nonce: randomUUID() };
  const value = seal(key, id, "state", data);
  expect(value).not.toContain(data.nonce);
  expect(unseal(key, id, "state", value)).toEqual(data);
  expect(() => unseal(key, randomUUID(), "state", value)).toThrow();
  expect(() => unseal(key, id, "connection", value)).toThrow();
  expect(() => unseal(key, id, "state", value.slice(2))).toThrow();
});
it("binds a short-lived single callback to the account revision", () => {
  const state = { nonce: randomUUID(), version: randomUUID(), until: Date.now() + 10000 };
  const url = new URL(authorize(client, state.nonce));
  expect(url.searchParams.get("scope")).toBe("read:sleep read:recovery offline");
  expect(url.href).not.toContain(client.secret);
  const callback = new URL(
    client.origin + "/account/whoop/callback?code=synthetic&state=" + state.nonce,
  );
  expect(callbackCode(callback, state, state.version)).toBe("synthetic");
  expect(callbackCode(callback, state, randomUUID())).toBeNull();
  expect(callbackCode(callback, { ...state, until: 0 }, state.version)).toBeNull();
  expect(callbackCode(callback, { ...state, nonce: randomUUID() }, state.version)).toBeNull();
  callback.searchParams.append("code", "another");
  expect(callbackCode(callback, state, state.version)).toBeNull();
});
it("uses scored main sleep, local wake date and matched noncalibrating recovery only", () => {
  const rows = sleepObservations(
    [sleep, { ...sleep, nap: true }, { ...sleep, score_state: "UNSCORABLE", score: null }, sleep],
    [recovery],
  );
  expect(rows).toEqual([
    {
      date: "2026-12-20",
      values: { sleep: 400, efficiency: 90, resting: 60, hrv: 43, recovery: 78 },
    },
  ]);
  expect(
    sleepObservations([sleep], [{ ...recovery, sleep_id: randomUUID() }])[0]?.values.resting,
  ).toBeUndefined();
  expect(
    sleepObservations(
      [sleep],
      [{ ...recovery, score: { ...recovery.score, user_calibrating: true } }],
    )[0]?.values.recovery,
  ).toBeUndefined();
  expect(
    sleepObservations(
      [
        { ...sleep, nap: true },
        { ...sleep, score_state: "PENDING_SCORE" },
      ],
      [],
    ),
  ).toEqual([]);
  expect(() => sleepObservations([{ ...sleep, timezone_offset: "bad" }], [])).toThrow();
});
it("follows pagination without fetching unselected recovery, fails closed on provider errors", async () => {
  const send = vi
    .fn()
    .mockResolvedValueOnce(Response.json({ records: [], next_token: "next" }))
    .mockResolvedValueOnce(Response.json({ records: [sleep] }))
    .mockResolvedValueOnce(new Response("private error", { status: 429 }));
  vi.stubGlobal("fetch", send);
  const source = whoopSource(randomUUID());
  expect(await source.read("2026-12-18", "2026-12-20", ["sleep"])).toHaveLength(1);
  expect(send).toHaveBeenCalledTimes(2);
  expect(send.mock.calls[1]?.[0]).toContain("nextToken=next");
  await expect(source.read("2026-12-18", "2026-12-20", ["sleep"])).rejects.toThrow(
    /^Provider unavailable$/,
  );
});
it("rotates refresh grants, keeps secrets server-side and revokes without following redirects", async () => {
  const refresh = randomUUID();
  const send = vi
    .fn()
    .mockResolvedValueOnce(
      Response.json({ access_token: randomUUID(), refresh_token: refresh, expires_in: 3600 }),
    )
    .mockResolvedValueOnce(new Response(null, { status: 204 }));
  vi.stubGlobal("fetch", send);
  const grant = await exchange(client, { refresh: randomUUID() });
  expect(grant.refresh === refresh).toBe(true);
  await revoke(grant.access);
  expect(send.mock.calls[1]?.[1]).toMatchObject({
    method: "DELETE",
    redirect: "error",
    cache: "no-store",
  });
});
