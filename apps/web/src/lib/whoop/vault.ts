import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { z } from "zod";
import { dailyMeasures } from "@protostack/outcomes-engine";
import { grantSchema } from "./provider";

const secret = z.string().regex(/^[!-~]{8,512}$/);
const configSchema = z.object({
  clientId: secret,
  secret,
  key: z.string().regex(/^[0-9a-f]{64}$/i),
  origin: z.url({ protocol: /^https$/ }).transform((value) => new URL(value).origin),
});
export function pilotConfig(env: NodeJS.ProcessEnv = process.env) {
  if (env["WHOOP_PILOT_ENABLED"] !== "true") return null;
  const result = configSchema.safeParse({
    clientId: env["WHOOP_CLIENT_ID"],
    secret: env["WHOOP_CLIENT_SECRET"],
    key: env["WHOOP_ENCRYPTION_KEY"],
    origin: env["PUBLIC_APP_URL"],
  });
  return result.success ? result.data : null;
}
export const choices = z
  .array(z.enum(dailyMeasuresKeys()))
  .min(1)
  .max(5)
  .refine((list) => new Set(list).size === list.length);
function dailyMeasuresKeys() {
  return Object.keys(dailyMeasures) as [
    keyof typeof dailyMeasures,
    ...(keyof typeof dailyMeasures)[],
  ];
}
export const connectionSchema = z.object({
  grant: grantSchema,
  started: z.iso.date(),
  towers: z.record(
    z.uuid(),
    z.object({ measures: choices, revision: z.int().nonnegative(), since: z.iso.date() }),
  ),
});
export type Connection = z.infer<typeof connectionSchema>;
export const stateSchema = z.object({ nonce: z.uuid(), version: z.uuid(), until: z.int() });
type Purpose = "connection" | "state";
export function seal(key: string, owner: string, purpose: Purpose, value: unknown) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", Buffer.from(key, "hex"), iv);
  cipher.setAAD(Buffer.from("pilot-v1/" + purpose + "/" + owner));
  const body = Buffer.concat([cipher.update(JSON.stringify(value), "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString("base64url");
}
export function unseal(key: string, owner: string, purpose: Purpose, envelope: string): unknown {
  const bytes = Buffer.from(envelope, "base64url");
  const cipher = createDecipheriv("aes-256-gcm", Buffer.from(key, "hex"), bytes.subarray(0, 12));
  cipher.setAAD(Buffer.from("pilot-v1/" + purpose + "/" + owner));
  cipher.setAuthTag(bytes.subarray(12, 28));
  return JSON.parse(
    Buffer.concat([cipher.update(bytes.subarray(28)), cipher.final()]).toString("utf8"),
  ) as unknown;
}
export function callbackCode(url: URL, stored: unknown, version: string) {
  const state = stateSchema.parse(stored);
  const params = url.searchParams;
  if (
    state.version !== version ||
    state.until <= Date.now() ||
    params.has("error") ||
    params.getAll("state").length !== 1 ||
    params.get("state") !== state.nonce ||
    params.getAll("code").length !== 1
  )
    return null;
  return (
    z
      .string()
      .regex(/^[!-~]{1,4096}$/)
      .safeParse(params.get("code")).data ?? null
  );
}
