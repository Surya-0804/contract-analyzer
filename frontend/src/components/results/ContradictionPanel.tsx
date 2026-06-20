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
    <section className="panel panel--accent">
      <div className="panel__heading">
        <div>
          <p className="eyebrow">Cross-clause review</p>
          <h2>Contradictions</h2>
        </div>
        <span className="panel__count panel__count--accent">
          {contradictions.length}
        </span>
      </div>

      <ul className="contradiction-list">
        {contradictions.map((item, index) => (
          <li key={`${index}-${item}`}>{item}</li>
        ))}
      </ul>
    </section>
  );
}
