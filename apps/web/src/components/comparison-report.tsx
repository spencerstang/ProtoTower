import Link from "next/link";
import { comparisonAttempt } from "@protostack/tower-engine";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { reportComparison } from "@/app/goals/actions";
export async function ComparisonReport({ id }: { id: string }) {
  const db = await createSupabaseServerClient(),
    r = await db?.rpc("my_comparison", { tid: id });
  const parsed = comparisonAttempt.safeParse(r?.data);
  if (!parsed.success) return null;
  const a = parsed.data,
    early = new Date().toISOString().slice(0, 10) < a.due;
  return (
    <section className="publication-panel" id="comparison">
      <h2>Your comparison result</h2>
      <Link href={"/goals/" + a.goal}>{a.title}</Link>
      <p>{a.measure}</p>
      <p>
        Follow-up date <time dateTime={a.due}>{a.due}</time> (UTC).{" "}
        {early ? "You can record an early stop now." : ""}
      </p>
      <form className="stacked-form" action={reportComparison}>
        <input name="towerId" type="hidden" value={id} />
        <label>
          How did it go?
          <select required name="outcome" defaultValue={a.outcome ?? ""}>
            <option value="" disabled>
              Choose a result
            </option>
            <option value="met" disabled={early}>
              Met goal
            </option>
            <option value="partial" disabled={early}>
              Partly met goal
            </option>
            <option value="missed" disabled={early}>
              Missed goal
            </option>
            <option value="stopped">Stopped early</option>
          </select>
        </label>
        <label>
          <input type="checkbox" name="changed" value="yes" defaultChecked={a.declaredChange} />I
          changed the plan when I tried it.
        </label>
        <p>
          Your result contributes to anonymous public counts. Changes to the stack are counted
          separately.
        </p>
        <button className="secondary-action">
          {a.outcome ? "Update comparison result" : "Share comparison result"}
        </button>
      </form>
      {a.outcome && (
        <p>
          Saved result ·{" "}
          {
            {
              met: "Met goal",
              partial: "Partly met",
              missed: "Missed goal",
              stopped: "Stopped early",
            }[a.outcome]
          }{" "}
          · {a.adapted ? "Adapted plan" : "Original plan"}
        </p>
      )}
    </section>
  );
}
