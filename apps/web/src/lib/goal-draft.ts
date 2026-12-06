import { cookies } from "next/headers";
import { matchStarterIntent } from "@protostack/tower-engine";

const cookieName = "pt-goal-draft";
const options = {
  path: "/towers/new",
  httpOnly: true,
  secure: process.env["APP_ENV"] !== "local",
  sameSite: "lax",
} as const;

export async function readGoalDraft() {
  const result = matchStarterIntent((await cookies()).get(cookieName)?.value);
  return result.ok ? result.intent : "";
}

export async function writeGoalDraft(value: string) {
  (await cookies()).set(cookieName, value, { ...options, maxAge: value ? 3600 : 0 });
}
