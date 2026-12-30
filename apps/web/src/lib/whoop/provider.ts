import type { DailySource, DailyObservation } from "@protostack/outcomes-engine";
import { z } from "zod";

const base = "https://api.prod.whoop.com";
const api = base + "/developer/v2";
const token = z.string().regex(/^[!-~]{1,4096}$/);
export const grantSchema = z.object({ access: token, refresh: token, expires: z.int().positive() });
export type Grant = z.infer<typeof grantSchema>;
export type Client = Readonly<{ clientId: string; secret: string; origin: string }>;
export function authorize(client: Client, state: string) {
  return (
    base +
    "/oauth/oauth2/auth?" +
    new URLSearchParams({
      response_type: "code",
      client_id: client.clientId,
      redirect_uri: client.origin + "/account/whoop/callback",
      scope: "read:sleep read:recovery offline",
      state,
    })
  );
}
async function request(url: string, init: RequestInit, signal: AbortSignal) {
  const response = await fetch(url, { ...init, signal, redirect: "error", cache: "no-store" });
  if (!response.ok) throw new Error("Provider unavailable");
  return response;
}
export async function exchange(
  client: Client,
  credentials: { code: string } | { refresh: string },
): Promise<Grant> {
  const body = new URLSearchParams({ client_id: client.clientId, client_secret: client.secret });
  if ("code" in credentials) {
    body.set("code", credentials.code);
    body.set("redirect_uri", client.origin + "/account/whoop/callback");
    body.set("grant_type", "authorization_code");
  } else {
    body.set("grant_type", "refresh_token");
    body.set("refresh_token", credentials.refresh);
    body.set("scope", "offline");
  }
  const response = await request(
    base + "/oauth/oauth2/token",
    { method: "POST", body },
    AbortSignal.timeout(6000),
  );
  const data = z
    .object({
      access_token: token,
      refresh_token: token,
      expires_in: z.int().min(1).max(31536000),
      token_type: z
        .string()
        .regex(/^bearer$/i)
        .optional(),
    })
    .parse((await response.json()) as unknown);
  return {
    access: data.access_token,
    refresh: data.refresh_token,
    expires: Date.now() + data.expires_in * 1000,
  };
}
export async function revoke(access: string) {
  await request(
    api + "/user/access",
    { method: "DELETE", headers: { Authorization: "Bearer " + access } },
    AbortSignal.timeout(5000),
  );
}

const percent = z.number().min(0).max(100);
const duration = z.int().min(0).max(86400000);
const status = z.enum(["SCORED", "PENDING_SCORE", "UNSCORABLE"]);
const sleep = z.object({
  id: z.uuid(),
  nap: z.boolean(),
  end: z.iso.datetime({ offset: true }),
  timezone_offset: z.string().regex(/^(Z|[+-](?:0\d|1[0-4]):[0-5]\d)$/),
  score_state: status,
  score: z
    .object({
      stage_summary: z.object({
        total_light_sleep_time_milli: duration,
        total_slow_wave_sleep_time_milli: duration,
        total_rem_sleep_time_milli: duration,
      }),
      sleep_efficiency_percentage: percent.nullish(),
    })
    .nullish(),
});
const recovery = z.object({
  sleep_id: z.uuid(),
  score_state: status,
  score: z
    .object({
      user_calibrating: z.boolean(),
      recovery_score: percent,
      resting_heart_rate: z.number().positive().max(300),
      hrv_rmssd_milli: z.number().nonnegative().max(5000),
    })
    .nullish(),
});

export function sleepObservations(
  sleeps: readonly unknown[],
  recoveries: readonly unknown[],
): DailyObservation[] {
  const scores = new Map(
    recoveries.map((value) => {
      const row = recovery.parse(value);
      return [
        row.sleep_id,
        row.score_state === "SCORED" && !row.score?.user_calibrating ? row.score : null,
      ] as const;
    }),
  );
  const nights = new Map<string, DailyObservation>();
  for (const raw of sleeps) {
    const row = sleep.parse(raw);
    if (row.nap || row.score_state !== "SCORED" || !row.score) continue;
    const offset = row.timezone_offset;
    const minutes =
      offset === "Z"
        ? 0
        : (offset.startsWith("-") ? -1 : 1) *
          (Number(offset.slice(1, 3)) * 60 + Number(offset.slice(4)));
    const date = new Date(Date.parse(row.end) + minutes * 60000).toISOString().slice(0, 10);
    const stage = row.score.stage_summary;
    const total =
      stage.total_light_sleep_time_milli +
      stage.total_slow_wave_sleep_time_milli +
      stage.total_rem_sleep_time_milli;
    if (!total || total > 86400000) continue;
    const prior = nights.get(date);
    if (prior && (prior.values.sleep ?? 0) >= total / 60000) continue;
    const score = scores.get(row.id);
    const efficiency = row.score.sleep_efficiency_percentage;
    nights.set(date, {
      date,
      values: {
        sleep: total / 60000,
        ...(efficiency == null ? {} : { efficiency }),
        ...(score
          ? {
              recovery: score.recovery_score,
              resting: score.resting_heart_rate,
              hrv: score.hrv_rmssd_milli,
            }
          : {}),
      },
    });
  }
  return [...nights.values()];
}

export function whoopSource(access: string): DailySource {
  return {
    async read(from, through, measures) {
      const signal = AbortSignal.timeout(9000);
      async function pages(path: string) {
        const params = new URLSearchParams({
          limit: "25",
          start: new Date(Date.parse(from) - 2 * 86400000).toISOString(),
          end: new Date().toISOString(),
        });
        const rows: unknown[] = [];
        for (let i = 0; i < 8; i++) {
          const response = await request(
            api + path + "?" + params,
            { headers: { Authorization: "Bearer " + access } },
            signal,
          );
          const page = z
            .object({
              records: z.array(z.unknown()).max(25),
              next_token: z.string().max(4096).nullish(),
            })
            .parse((await response.json()) as unknown);
          rows.push(...page.records);
          if (!page.next_token) return rows;
          params.set("nextToken", page.next_token);
        }
        throw new Error("Incomplete provider history");
      }
      const [sleeps, recoveries] = await Promise.all([
        pages("/activity/sleep"),
        measures.some((m) => m === "recovery" || m === "hrv" || m === "resting")
          ? pages("/recovery")
          : [],
      ]);
      return sleepObservations(sleeps, recoveries).filter(
        (row) => row.date >= from && row.date <= through,
      );
    },
  };
}
