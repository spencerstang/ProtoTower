import { eventMethod } from "@/lib/assistant-events";
import { POST as acknowledge } from "../api/v1/reminders/acknowledge/route";
import { issuer } from "@/lib/oauth";
import { resourceTools, resources, runResource } from "@/lib/assistant-resources";
import { callEntryTool, entryTools } from "@/lib/entry-tools";
import { GET as reminders } from "../api/v1/reminders/route";
import { GET as read, POST as propose } from "../api/v1/assistant/route";
import spec from "../assistant-openapi.json/definition.json";

const version = "2025-11-25";
const methods = spec.paths["/api/v1/assistant"];
const towerId = { type: "string", format: "uuid" };
const proposal = methods.post.requestBody.content["application/json"].schema;
const tools = [
  {
    name: "acknowledgeReminder",
    description:
      "After delivering a private reminder, acknowledge its ID to remove it from this connection’s feed.",
    inputSchema: {
      type: "object",
      properties: { id: { type: "string" } },
      required: ["id"],
      additionalProperties: false,
    },
  },
  ...resourceTools,
  ...entryTools,
  {
    name: "listDueReminders",
    description: "Read pending check-ins for this period. Deliver each reminder ID once.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
  },
  {
    name: "readTowers",
    description: methods.get.description,
    inputSchema: { type: "object", properties: { towerId }, additionalProperties: false },
  },
  {
    name: "addMeasurement",
    description: methods.post.description,
    inputSchema: {
      ...proposal,
      properties: { ...proposal.properties, towerId },
      required: [...proposal.required, "towerId"],
      additionalProperties: false,
    },
  },
];
const record = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === "object" && !Array.isArray(v);
const headers = { "Cache-Control": "private, no-store", Vary: "Authorization, Origin" };
export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin && origin !== process.env["PUBLIC_APP_URL"])
    return new Response(null, { status: 403, headers });
  if (!request.headers.get("content-type")?.includes("application/json"))
    return new Response(null, { status: 415, headers });
  const authorization = request.headers.get("authorization") ?? "";
  // Validate the credential even for discovery and initialization.
  const endpoint = new URL("/api/v1/assistant", request.url);
  const listing = await read(new Request(endpoint, { headers: { authorization } }));
  if (!listing.ok) {
    const base = issuer();
    if (listing.status === 401 && base)
      listing.headers.set(
        "WWW-Authenticate",
        'Bearer resource_metadata="' + base + '/.well-known/oauth-protected-resource/mcp"',
      );
    return listing;
  }
  let id: unknown = null;
  const error = (code: number, message: string, status = 200) =>
    Response.json({ jsonrpc: "2.0", id, error: { code, message } }, { status, headers });
  const result = (value: unknown) =>
    Response.json({ jsonrpc: "2.0", id, result: value }, { headers });
  let message: unknown;
  const reader = request.body?.getReader();
  if (!reader) return error(-32700, "Missing JSON", 400);
  const bytes: number[] = [];
  try {
    for (;;) {
      const part = await reader.read();
      if (part.done) break;
      if (part.value.length + bytes.length > 16384) {
        await reader.cancel();
        return error(-32600, "Request too large", 413);
      }
      bytes.push(...part.value);
    }
    message = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes)));
  } catch {
    return error(-32700, "Invalid JSON", 400);
  }
  if (!record(message) || message["jsonrpc"] !== "2.0" || typeof message["method"] !== "string")
    return error(-32600, "Invalid request", 400);
  if (message["id"] === undefined && message["method"].startsWith("notifications/"))
    return new Response(null, { status: 202, headers });
  if (typeof message["id"] !== "number" && typeof message["id"] !== "string")
    return error(-32600, "Invalid id", 400);
  id = message["id"];
  if (message["method"] === "initialize")
    return result({
      protocolVersion: version,
      capabilities: { tools: {}, events: {} },
      serverInfo: { name: "ProtoTower", version: "1.0.0" },
    });
  if (message["method"] === "ping") return result({});
  if (message["method"].startsWith("events/")) {
    const reply = await eventMethod(message["method"], message["params"], authorization);
    return Response.json({ jsonrpc: "2.0", id, ...reply }, { headers });
  }
  if (message["method"] === "tools/list") return result({ tools });
  if (message["method"] !== "tools/call") return error(-32601, "Unknown method");
  const p = message["params"];
  if (!record(p) || !record(p["arguments"] ?? {})) return error(-32602, "Invalid tool arguments");
  const args = record(p["arguments"]) ? p["arguments"] : {};
  const { towerId: tid, ...body } = args;
  if (tid !== undefined && typeof tid !== "string") return error(-32602, "Invalid tower ID");
  if (typeof tid === "string") endpoint.searchParams.set("towerId", tid);
  let response: Response;
  if (p["name"] === "acknowledgeReminder" && typeof args["id"] === "string")
    response = await acknowledge(
      new Request(request.url, {
        method: "POST",
        headers: {
          authorization,
          "Idempotency-Key": args["id"],
          "content-type": "application/json",
        },
        body: JSON.stringify({ id: args["id"] }),
      }),
    );
  else if (p["name"] === "readTowers" && !Object.keys(body).length)
    response = tid ? await read(new Request(endpoint, { headers: { authorization } })) : listing;
  else if (p["name"] === "listDueReminders" && !Object.keys(args).length)
    response = await reminders(request);
  else if (p["name"] === "addMeasurement" && tid)
    response = await propose(
      new Request(endpoint, {
        method: "POST",
        headers: { authorization, "content-type": "application/json" },
        body: JSON.stringify(body),
      }),
    );
  else {
    const route = resources.find((e) => e.op.operationId === p["name"]);
    const entryResult = route
      ? await runResource(route, args, request)
      : await callEntryTool(p["name"], args, request);
    if (!entryResult) return error(-32602, "Unknown tool or invalid arguments");
    response = entryResult;
  }
  return result({
    content: [{ type: "text", text: await response.text() }],
    isError: !response.ok,
  });
}
