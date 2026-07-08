import type { Clause } from "../../types/contract";
import { RiskCircle } from "./RiskCircle";

interface ClauseEntryProps {
  clause: Clause;
  onToggle: () => void;
}

export function ClauseEntry({ clause, onToggle }: ClauseEntryProps) {
  const tone = clause.risk_score >= 4 ? "red" : clause.risk_score === 3 ? "amber" : "green";

  return (
    <article className="clause-entry">
      <div className="clause-entry__body">
        <button
          className={`clause-entry__header clause-tone-${tone}`}
          type="button"
          onClick={onToggle}
        >
          clause {String(clause.clause_id).padStart(2, "0")} &mdash; {clause.heading.toLowerCase()}
        </button>

        <p className="clause-entry__text">{clause.raw_text}</p>
      </div>

      <aside className="clause-entry__margin">
        <RiskCircle score={clause.risk_score} />
        <p className={`clause-entry__note clause-tone-${tone}`}>{clause.risk_reasoning}</p>
      </aside>
    </article>
  );
}
