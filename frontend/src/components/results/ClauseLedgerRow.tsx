import type { Clause } from "../../types/contract";
import { RiskCircle } from "./RiskCircle";

interface ClauseLedgerRowProps {
  clause: Clause;
  expanded: boolean;
  onToggle: () => void;
}

export function ClauseLedgerRow({ clause, expanded, onToggle }: ClauseLedgerRowProps) {
  return (
    <button className={`clause-ledger ${expanded ? "clause-ledger--expanded" : ""}`} type="button" onClick={onToggle} aria-expanded={expanded}>
      <div className="clause-ledger__meta">
        <p className={`clause-ledger__label clause-tone-${clause.risk_score >= 4 ? "red" : clause.risk_score === 3 ? "amber" : "green"}`}>
          clause {String(clause.clause_id).padStart(2, "0")} &mdash; {clause.heading.toLowerCase()}
        </p>
      </div>
      <div className="clause-ledger__right">
        <RiskCircle score={clause.risk_score} />
      </div>
    </button>
  );
}
