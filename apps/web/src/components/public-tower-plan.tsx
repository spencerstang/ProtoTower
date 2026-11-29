import type { PublicPreview } from "@protostack/tower-engine";
export function PublicTowerPlan({ plan }: { plan: PublicPreview }) {
  return (
    <>
      <h3>Protocols</h3>
      <ol>
        {plan.protocols.map((p, i) => (
          <li key={i}>
            <strong>{p.title}</strong>
            <p>{p.howTo}</p>
          </li>
        ))}
      </ol>
      {plan.measures.length > 0 && (
        <>
          <h3>What to measure</h3>
          <ul>
            {plan.measures.map((m, i) => (
              <li key={i}>{m}</li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
