import { assistantScopes } from "@protostack/authorization";
import { issuer } from "@/lib/oauth";
export function GET() {
  const base = issuer();
  if (!base) return new Response(null, { status: 503 });
  return Response.json({
    issuer: base,
    authorization_endpoint: base + "/oauth/authorize",
    token_endpoint: base + "/oauth/token",
    response_types_supported: ["code"],
    grant_types_supported: ["authorization_code", "refresh_token"],
    code_challenge_methods_supported: ["S256"],
    token_endpoint_auth_methods_supported: ["none", "client_secret_basic", "client_secret_post"],
    scopes_supported: assistantScopes,
    service_documentation: base + "/account/assistant",
  });
}
