import api from "../app/assistant-openapi.json/definition.json";
import { GET as handle } from "../app/api/v1/towers/[towerId]/entries/[[...path]]/route";
const base = "/api/v1/towers/{towerId}/entries";
const collection = api.paths[base],
  individual = api.paths["/api/v1/towers/{towerId}/entries/{entryId}"];
const routes = [
  { method: "GET", action: collection.get },
  { method: "POST", action: collection.post },
  { method: "POST", action: api.paths["/api/v1/towers/{towerId}/entries/bulk"].post },
  { method: "PATCH", action: individual.patch },
  { method: "DELETE", action: individual.delete },
];
export const entryTools = routes.map(({ action }) => {
  const properties: Record<string, unknown> = {},
    required: string[] = [];
  for (const p of action.parameters) {
    properties[p.name] = p.schema;
    if (p.required) required.push(p.name);
  }
  if ("requestBody" in action) {
    properties["body"] = action.requestBody.content["application/json"].schema;
    required.push("body");
  }
  return {
    name: action.operationId,
    description: action.description,
    inputSchema: { type: "object", properties, required, additionalProperties: false },
  };
});
export async function callEntryTool(
  name: unknown,
  args: Record<string, unknown>,
  request: Request,
) {
  const route = routes.find((r) => r.action.operationId === name);
  if (!route) return null;
  const towerId = args["towerId"],
    id = args["entryId"];
  if (typeof towerId !== "string" || (id !== undefined && typeof id !== "string"))
    return Response.json({ error: { code: "invalid_id" } }, { status: 400 });
  const path = route.action.operationId === "bulkLogEntries" ? ["bulk"] : id ? [id] : [];
  const headers = new Headers({
    "content-type": "application/json",
    authorization: request.headers.get("authorization") ?? "",
  });
  if (typeof args["Idempotency-Key"] === "string")
    headers.set("Idempotency-Key", args["Idempotency-Key"]);
  const url = new URL(request.url);
  for (const key of ["limit", "cursor", "from", "to", "confirm"]) {
    if (args[key] !== undefined) url.searchParams.set(key, String(args[key]));
  }
  return handle(
    new Request(url, {
      method: route.method,
      headers,
      ...(args["body"] ? { body: JSON.stringify(args["body"]) } : {}),
    }),
    { params: Promise.resolve({ towerId, path }) },
  );
}
