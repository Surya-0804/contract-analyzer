import { EmptyState } from "../shared/EmptyState";
import { AlertTriangle } from "lucide-react";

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
      <AlertTriangle className="rl-contradiction-icon" size={24} />
      <div className="rl-contradiction__content">
        <h3 className="rl-contradiction__eyebrow">contradictions found</h3>
        <ul className="rl-contradiction__list">
          {contradictions.map((item, index) => (
            <li key={`${index}-${item}`}>{item}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}
