import type { Clause } from "../../types/contract";
import { RiskBadge } from "../shared/RiskBadge";

interface ClauseCardProps {
  clause: Clause;
}

export function ClauseCard({ clause }: ClauseCardProps) {
  return (
    <article
      className={`clause-card clause-card--${clause.risk_score >= 4 ? "high" : clause.risk_score === 3 ? "mid" : "low"}`}
    >
      <div className="clause-card__header">
        <div>
          <p className="eyebrow">Clause {clause.clause_id}</p>
          <h3>{clause.heading}</h3>
        </div>
        <RiskBadge score={clause.risk_score} />
      </div>

      <div className="clause-card__meta">
        <span>{clause.clause_type}</span>
        <span>Risk reasoning included</span>
      </div>

      <p className="clause-card__reasoning">{clause.risk_reasoning}</p>

      <details className="clause-card__details">
        <summary>Read clause text</summary>
        <p>{clause.raw_text}</p>
      </details>
    </article>
  );
}
