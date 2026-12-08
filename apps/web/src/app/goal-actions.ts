"use server";

import { matchStarterIntent } from "@protostack/tower-engine";
import { redirect } from "next/navigation";
import { getVerifiedPrincipal } from "@/lib/auth";
import { signInPath } from "@/lib/auth-return";
import { writeGoalDraft } from "@/lib/goal-draft";

export async function prepareCustomGoal(
  _previous: { error: boolean; value: string },
  form: FormData,
) {
  const value = form.get("goal");
  const goal = matchStarterIntent(value);
  if (!goal.ok) return { error: true, value: typeof value === "string" ? value.slice(0, 160) : "" };
  await writeGoalDraft(goal.intent);
  const principal = await getVerifiedPrincipal();
  const destination = "/towers/new";
  redirect(
    principal.status === "available" && principal.principal.kind === "authenticated"
      ? destination
      : signInPath(destination),
  );
}
