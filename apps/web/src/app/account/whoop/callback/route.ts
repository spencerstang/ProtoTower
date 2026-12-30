import { cookies } from "next/headers";
import { pilotSession } from "@/lib/whoop/session";
import { callbackCode, unseal } from "@/lib/whoop/vault";
import { exchange } from "@/lib/whoop/provider";

export async function GET(request: Request) {
  const session = await pilotSession();
  if (!session || session.connection) return new Response(null, { status: 404 });
  const jar = await cookies();
  const raw = jar.get("__Host-pt-whoop")?.value;
  jar.set("__Host-pt-whoop", "", {
    secure: true,
    httpOnly: true,
    path: "/",
    sameSite: "lax",
    maxAge: 0,
  });
  let status = "failed";
  try {
    const state = unseal(session.config.key, session.owner, "state", raw ?? "");
    const code = callbackCode(new URL(request.url), state, session.version);
    if (code) {
      await session.update(async () => ({
        grant: await exchange(session.config, { code }),
        started: new Date().toISOString().slice(0, 10),
        towers: {},
      }));
      status = "linked";
    }
  } catch {
    // Never forward the code, provider response or OAuth errors into a URL or log.
  }
  return Response.redirect(session.config.origin + "/account/whoop?status=" + status, 303);
}
