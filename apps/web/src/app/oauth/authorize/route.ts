import { NextResponse } from "next/server";
import { authorizationRequest } from "@protostack/authorization";
import { issuer, oauthHeaders, flowCookie } from "@/lib/oauth";
export function GET(request: Request) {
  const base = issuer();
  if (!base) return new Response(null, { status: 503 });
  const flow = authorizationRequest(new URL(request.url).searchParams, base + "/mcp");
  if (!flow)
    return Response.json({ error: "invalid_request" }, { status: 400, headers: oauthHeaders });
  const res = NextResponse.redirect(base + "/oauth/consent", {
    status: 303,
    headers: oauthHeaders,
  });
  res.cookies.set(flowCookie, JSON.stringify(flow), {
    httpOnly: true,
    secure: base.startsWith("https:"),
    sameSite: "lax",
    path: "/oauth/consent",
    maxAge: 600,
  });
  return res;
}
