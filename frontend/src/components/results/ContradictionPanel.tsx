import { EmptyState } from "../shared/EmptyState";

interface ContradictionPanelProps {
  contradictions: string[];
}

export function ContradictionPanel({
  contradictions,
}: ContradictionPanelProps) {
  if (contradictions.length === 0) {
    return (
      <EmptyState
        title="No contradictions found"
        description="If the analysis flags a mismatch between clauses, it will appear here."
      />
    );
  }

  return (
    <section className="rl-contradiction">
      <p className="rl-contradiction__eyebrow">contradiction found</p>

      <ul className="rl-contradiction__list">
        {contradictions.map((item, index) => (
          <li key={`${index}-${item}`}>{item}</li>
        ))}
      </ul>
    </section>
  );
}
