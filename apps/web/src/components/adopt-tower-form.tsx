import { adoptTower } from "@/app/towers/publication-actions";
import type { PublicPreview } from "@protostack/tower-engine";
export function AdoptTowerForm({
  id,
  plan,
  invited = false,
}: {
  id: string;
  plan: PublicPreview;
  invited?: boolean;
}) {
  const { title, protocols, measures } = plan;
  return (
    <form action={adoptTower}>
      <input type="hidden" name="reference" value={id} />
      <input type="hidden" name="invited" value={String(invited)} />
      <input type="hidden" name="plan" value={JSON.stringify({ title, protocols, measures })} />
      <button className="primary-action">Adopt this tower</button>
    </form>
  );
}
