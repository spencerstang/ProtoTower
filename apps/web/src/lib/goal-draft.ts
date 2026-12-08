import { cookies } from "next/headers";
import { matchStarterIntent } from "@protostack/tower-engine";

const setupCookie = { name: "pt-goal-draft", path: "/towers/new" };
const signInCookie = { name: "pt-goal-pending", path: "/auth/confirm" };
const lifetime = 3600;

function cookieOptions(path: string, maxAge: number) {
  return {
    path,
    maxAge,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env["APP_ENV"] !== "local",
  } as const;
}

export async function readGoalDraft() {
  const result = matchStarterIntent((await cookies()).get(setupCookie.name)?.value);
  return result.ok ? result.intent : "";
}

export async function writeGoalDraft(value: string, maxAge = lifetime) {
  (await cookies()).set(
    setupCookie.name,
    value,
    cookieOptions(setupCookie.path, value ? maxAge : 0),
  );
}

export async function keepGoalUntilSignIn(value: string) {
  const expires = Math.floor(Date.now() / 1000) + lifetime;
  (await cookies()).set(
    signInCookie.name,
    `${expires}:${value}`,
    cookieOptions(signInCookie.path, lifetime),
  );
}

// Confirmation can render its destination from the same server action. Move the
// draft into the setup response so both that render and a full navigation see it.
export async function resumeGoalAfterSignIn(destination: string | undefined) {
  const jar = await cookies();
  const pending = jar.get(signInCookie.name)?.value;
  if (!pending || destination !== setupCookie.path) return;
  jar.set(signInCookie.name, "", cookieOptions(signInCookie.path, 0));
  const separator = pending.indexOf(":");
  const maxAge = Number(pending.slice(0, separator)) - Math.floor(Date.now() / 1000);
  const goal = matchStarterIntent(pending.slice(separator + 1));
  if (separator > 0 && Number.isInteger(maxAge) && maxAge > 0 && maxAge <= lifetime && goal.ok) {
    await writeGoalDraft(goal.intent, maxAge);
  }
}
