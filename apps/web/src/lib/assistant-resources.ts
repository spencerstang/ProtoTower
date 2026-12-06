import type { Database, Json } from "@protostack/database";
import { createClient } from "@supabase/supabase-js";
import definition from "../app/assistant-openapi.json/definition.json";
import { getSupabaseConnection } from "./supabase/server";
type Schema = {
  type?: string | string[];
  enum?: readonly string[];
  const?: unknown;
  format?: string;
  properties?: Record<string, Schema>;
  required?: readonly string[];
  items?: Schema;
  oneOf?: readonly Schema[];
  minItems?: number;
  maxItems?: number;
  minimum?: number;
  maximum?: number;
  additionalProperties?: boolean;
};
type Operation = {
  operationId: string;
  "x-resource"?: string;
  parameters?: readonly { name: string; in: string; schema: Schema; required?: boolean }[];
  requestBody?: { content: { "application/json": { schema: Schema } } };
};
type Endpoint = { op: Operation; method: string; path: string };
export const resources: Endpoint[] = [];
for (const [path, methods] of Object.entries(definition.paths))
  for (const [method, value] of Object.entries(methods)) {
    const op: Operation = value;
    if (op["x-resource"]) resources.push({ path, method: method.toUpperCase(), op });
  }
const isObject = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);
function valid(s: Schema, v: unknown): boolean {
  if (s.oneOf) return s.oneOf.some((item) => valid(item, v));
  if (s.const !== undefined) return s.const === v;
  if (s.enum && !s.enum.some((value) => value === v)) return false;
  const kinds = Array.isArray(s.type) ? s.type : [s.type];
  if (!s.type) return true;
  if (v === null) return kinds.includes("null");
  if (Array.isArray(v))
    return (
      kinds.includes("array") &&
      v.length >= (s.minItems ?? 0) &&
      v.length <= (s.maxItems ?? 10000) &&
      v.every((item) => !s.items || valid(s.items, item))
    );
  if (isObject(v))
    return (
      kinds.includes("object") &&
      (s.required ?? []).every((k) => Object.hasOwn(v, k)) &&
      Object.entries(v).every(([k, item]) =>
        s.properties && Object.hasOwn(s.properties, k)
          ? valid(s.properties[k]!, item)
          : s.additionalProperties !== false,
      )
    );
  if (typeof v === "number")
    return (
      (kinds.includes("number") || (kinds.includes("integer") && Number.isInteger(v))) &&
      Number.isFinite(v) &&
      v >= (s.minimum ?? -Infinity) &&
      v <= (s.maximum ?? Infinity)
    );
  if (typeof v === "string")
    return (
      kinds.includes("string") &&
      (!s.format ||
        (s.format === "uuid"
          ? /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(v)
          : s.format === "date"
            ? /^\d{4}-\d{2}-\d{2}$/.test(v)
            : true))
    );
  return kinds.includes(typeof v);
}
function toolSchema(op: Operation): Schema {
  const properties: Record<string, Schema> = {},
    required: string[] = [];
  for (const p of op.parameters ?? []) {
    properties[p.name] = p.schema;
    if (p.required) required.push(p.name);
  }
  if (op.requestBody) {
    properties["body"] = op.requestBody.content["application/json"].schema;
    required.push("body");
  }
  return { type: "object", properties, required, additionalProperties: false };
}
export const resourceTools = resources.map(({ op }) => ({
  name: op.operationId,
  description: op.operationId.replace(/([A-Z])/g, " $1") + ".",
  inputSchema: toolSchema(op),
}));
function csv(document: unknown) {
  const rows = [["path", "value"]];
  function flatten(value: unknown, parts: string[]) {
    if (Array.isArray(value) && value.length) {
      value.forEach((v, i) => flatten(v, [...parts, String(i)]));
      return;
    }
    if (isObject(value) && Object.keys(value).length) {
      Object.entries(value).forEach(([k, v]) => flatten(v, [...parts, k]));
      return;
    }
    rows.push([parts.join("/"), JSON.stringify(value)]);
  }
  flatten(document, []);
  return rows
    .map((row) => row.map((v) => '"' + v.replace(/"/g, '""') + '"').join(","))
    .join("\r\n");
}
export async function runResource(
  endpoint: Endpoint,
  args: Record<string, unknown>,
  request: Request,
) {
  const headers = new Headers({ "Cache-Control": "private, no-store", Vary: "Authorization" });
  const fail = (code: string, status: number) =>
    Response.json({ error: { code } }, { status, headers });
  const credential = /^Bearer (pta_[a-f0-9]{64})$/.exec(
    request.headers.get("authorization") ?? "",
  )?.[1];
  if (!credential) return fail("invalid_connection", 401);
  if (!valid(toolSchema(endpoint.op), args)) return fail("invalid_request", 400);
  const config = getSupabaseConnection();
  if (!config) return fail("service_unavailable", 503);
  const { towerId, childId, body, "Idempotency-Key": key, ...query } = args;
  const kind = endpoint.op["x-resource"];
  if (!kind) return fail("not_found", 404);
  const client = createClient<Database>(config.url, config.anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await client.rpc("assistant_resource", {
    credential,
    kind,
    verb: endpoint.method.toLowerCase(),
    tid: typeof towerId === "string" ? towerId : null,
    child: typeof childId === "string" ? childId : null,
    input: JSON.parse(JSON.stringify({ ...query, ...(isObject(body) ? body : {}) })) as Json,
    ...(typeof key === "string" ? { request_key: key } : {}),
  });
  if (error) {
    const map: Record<string, readonly [string, number]> = {
      "42501": ["invalid_connection", 401],
      PT409: ["variant_required", 409],
      PT403: ["insufficient_scope", 403],
      P0002: ["not_found", 404],
      "40001": ["idempotency_conflict", 409],
    };
    const mapped = map[error.code];
    if (mapped) return fail(...mapped);
    return /^(22|23)/.test(error.code)
      ? fail("invalid_request", 400)
      : fail("service_unavailable", 503);
  }
  if (
    !data ||
    typeof data !== "object" ||
    Array.isArray(data) ||
    typeof data["remaining"] !== "number" ||
    typeof data["reset"] !== "number"
  )
    return fail("invalid_service_response", 502);
  headers.set("RateLimit-Limit", "60");
  headers.set("RateLimit-Remaining", String(data["remaining"]));
  headers.set("RateLimit-Reset", String(data["reset"]));
  if (data["conflict"] === true) return fail("idempotency_conflict", 409);
  if (data["limited"]) return fail("rate_limited", 429);
  if (kind === "export" && query["format"] === "csv") {
    headers.set("Content-Type", "text/csv; charset=utf-8");
    headers.set("Content-Disposition", 'attachment; filename="prototower.csv"');
    return new Response(csv(data["data"]), { headers });
  }
  return Response.json(data["data"], { headers });
}
export async function resourceRequest(request: Request) {
  const url = new URL(request.url),
    parts = url.pathname.replace(/\/$/, "").split("/");
  for (const e of resources) {
    if (e.method !== request.method) continue;
    const pattern = e.path.split("/");
    if (pattern.length !== parts.length) continue;
    const args: Record<string, unknown> = {};
    let matched = true;
    pattern.forEach((s, i) => {
      if (s.startsWith("{")) args[s.slice(1, -1)] = parts[i];
      else if (s !== parts[i]) matched = false;
    });
    if (!matched) continue;
    for (const [k, v] of url.searchParams) {
      args[k] = k === "limit" ? Number(v) : k === "confirm" ? v === "true" : v;
    }
    if (request.method === "POST") args["Idempotency-Key"] = request.headers.get("Idempotency-Key");
    if (e.op.requestBody) {
      if (!request.headers.get("content-type")?.includes("application/json"))
        return Response.json({ error: { code: "expected_json" } }, { status: 415 });
      const reader = request.body?.getReader();
      let size = 0;
      const chunks: number[] = [];
      try {
        if (!reader) throw Error();
        for (;;) {
          const part = await reader.read();
          if (part.done) break;
          size += part.value.length;
          if (size > 65536) {
            await reader.cancel();
            return Response.json({ error: { code: "payload_too_large" } }, { status: 413 });
          }
          chunks.push(...part.value);
        }
        args["body"] = JSON.parse(new TextDecoder().decode(Uint8Array.from(chunks)));
      } catch {
        return Response.json({ error: { code: "invalid_json" } }, { status: 400 });
      }
    }
    return runResource(e, args, request);
  }
  return Response.json({ error: { code: "not_found" } }, { status: 404 });
}
