import { anonymousDatabase, issuer, readSmallBody } from "./oauth";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";

// The queue carries only a ticket. Even a queue reader needs this independent worker credential.
export function deliveryWorkerProof() {
  const key = process.env["ADMIN_DIAGNOSTICS_TOKEN"];
  return key && key.length >= 32
    ? createHmac("sha256", key).update("prototower/reminder-worker/v1").digest("hex")
    : null;
}
export const eventName = "tower.checkin_due";
export const eventDefinition = {
  name: eventName,
  description: "A scheduled tower outcome check-in is due.",
  delivery: ["webhook"],
  inputSchema: { type: "object", properties: {}, additionalProperties: false },
  payloadSchema: {
    type: "object",
    properties: { reminderId: { type: "string" }, towerId: { type: "string", format: "uuid" } },
    required: ["reminderId", "towerId"],
    additionalProperties: false,
  },
};
const record = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === "object" && !Array.isArray(v);
// Destinations are provider-operated HTTPS origins. A private agent can use an operator-reviewed origin or the authenticated pull/ack API.
const providerOrigins = [
  "https://chatgpt.com",
  "https://api.openai.com",
  "https://hooks.openai.com",
  "https://hooks.chatgpt.com",
  "https://claude.ai",
  "https://grok.com",
];
export function callbackAllowed(value: string, additional: string[] = []) {
  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      !url.username &&
      !url.password &&
      !url.hash &&
      !url.port &&
      value.length <= 2048 &&
      [...providerOrigins, ...additional].includes(url.origin)
    );
  } catch {
    return false;
  }
}
function approved(url: string) {
  return callbackAllowed(
    url,
    (process.env["ASSISTANT_EVENT_ORIGINS"] ?? "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
  );
}
function signerValid(secret: unknown): secret is string {
  if (typeof secret !== "string" || !/^whsec_[A-Za-z0-9+/]{32,86}={0,2}$/.test(secret))
    return false;
  const key = Buffer.from(secret.slice(6), "base64");
  return key.length >= 24 && key.length <= 64 && key.toString("base64") === secret.slice(6);
}
export async function signedHeaders(
  secret: string,
  id: string,
  body: string,
  subscription: string,
  seconds: number,
) {
  const key = await crypto.subtle.importKey(
    "raw",
    Buffer.from(secret.slice(6), "base64"),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(id + "." + seconds + "." + body),
  );
  return {
    "content-type": "application/json",
    "webhook-id": id,
    "webhook-timestamp": String(seconds),
    "webhook-signature": "v1," + Buffer.from(sig).toString("base64"),
    "X-MCP-Subscription-Id": subscription,
  };
}
export async function sendDelivery(job: unknown, transport: typeof fetch = fetch) {
  if (!record(job)) return false;
  const { subscription, url, secret, eventId, reminder, towerId, timestamp } = job;
  if (
    typeof url !== "string" ||
    !approved(url) ||
    !signerValid(secret) ||
    typeof subscription !== "string" ||
    typeof eventId !== "string" ||
    typeof timestamp !== "string" ||
    typeof reminder !== "string"
  )
    return false;
  const verification = reminder === "verification",
    challenge = crypto.randomUUID();
  if (!verification && typeof towerId !== "string") return false;
  const body = JSON.stringify(
    verification
      ? { type: "verification", challenge }
      : {
          eventId,
          name: eventName,
          timestamp,
          data: { reminderId: reminder, towerId },
          cursor: null,
        },
  );
  try {
    const response = await transport(url, {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(7000),
      headers: await signedHeaders(
        secret,
        eventId,
        body,
        subscription,
        Math.floor(Date.now() / 1000),
      ),
      body,
    });
    if (!verification || !response.ok) {
      await response.body?.cancel();
      return response.ok;
    }
    const raw = await readSmallBody(response, 1024);
    if (!raw) return false;
    const obj: unknown = JSON.parse(raw);
    if (!record(obj) || typeof obj["challenge"] !== "string") return false;
    const echo = Buffer.from(obj["challenge"]);
    return echo.length === challenge.length && timingSafeEqual(echo, Buffer.from(challenge));
  } catch {
    return false;
  }
}
type EventReply =
  { result: unknown } | { error: { code: number; message: string; data?: { reason: string } } };
export async function eventMethod(
  method: string,
  params: unknown,
  authorization: string,
): Promise<EventReply> {
  if (method === "events/list") return { result: { events: [eventDefinition] } };
  if (method !== "events/subscribe" && method !== "events/unsubscribe")
    return { error: { code: -32601, message: "Unknown event method" } };
  const bad = { error: { code: -32602, message: "Invalid event or webhook destination" } };
  if (
    !record(params) ||
    params["name"] !== eventName ||
    !record(params["arguments"]) ||
    Object.keys(params["arguments"]).length ||
    !record(params["delivery"])
  )
    return bad;
  const delivery = params["delivery"],
    url = delivery["url"],
    secret = delivery["secret"];
  if (delivery["mode"] !== "webhook" || typeof url !== "string" || !approved(url)) return bad;
  const db = anonymousDatabase();
  if (!db) return { error: { code: -32603, message: "Service unavailable" } };
  const pump =
    issuer() === "https://prototower.ai"
      ? "https://prototower.ai"
      : "https://protostack-web-staging.spencer-4e6.workers.dev";
  const proof = deliveryWorkerProof();
  if (!proof) return { error: { code: -32603, message: "Reminder worker unavailable" } };
  const args = {
    worker_digest: createHash("sha256").update(proof).digest("hex"),
    credential: authorization.slice(7),
    callback: url,
    pump_origin: pump,
    signer: typeof secret === "string" ? secret : null,
  };
  if (method === "events/subscribe" && !signerValid(secret)) return bad;
  const first = await db.rpc("agent_event_subscription", {
    ...args,
    op: method === "events/subscribe" ? "subscribe" : "unsubscribe",
  });
  if (first.error) return { error: { code: -32603, message: "Subscription unavailable" } };
  if (method === "events/unsubscribe") return { result: {} };
  let data: unknown = first.data;
  for (let i = 0; i < 14; i++) {
    if (
      record(data) &&
      data["verified"] === true &&
      typeof data["id"] === "string" &&
      typeof data["refreshBefore"] === "string"
    )
      return {
        result: {
          id: data["id"],
          refreshBefore: data["refreshBefore"],
          cursor: null,
          truncated: false,
        },
      };
    await new Promise((r) => setTimeout(r, 550));
    data = (await db.rpc("agent_event_subscription", { ...args, signer: null, op: "status" })).data;
  }
  return {
    error: {
      code: -32015,
      message: "Webhook verification pending or failed",
      data: { reason: "challenge_failed" },
    },
  };
}
