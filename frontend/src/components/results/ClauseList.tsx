import { useMemo } from "react";
import type { Clause } from "../../types/contract";
import { ClauseCard } from "./ClauseCard";
import { EmptyState } from "../shared/EmptyState";

interface ClauseListProps {
  clauses: Clause[];
}

export function ClauseList({ clauses }: ClauseListProps) {
  const sortedClauses = useMemo(() => {
    return [...clauses].sort((left, right) => {
      if (right.risk_score !== left.risk_score) {
        return right.risk_score - left.risk_score;
      }

      return left.clause_id - right.clause_id;
    });
  }, [clauses]);

  if (sortedClauses.length === 0) {
    return (
      <EmptyState
        title="No clauses detected"
        description="When the backend returns no clauses, this panel will stay in a safe empty state."
      />
    );
  }

  return (
    <section className="panel">
      <div className="panel__heading">
        <div>
          <p className="eyebrow">Clause review</p>
          <h2>Risk-ranked clauses</h2>
        </div>
        <span className="panel__count">{sortedClauses.length}</span>
      </div>

      <div className="clause-list">
        {sortedClauses.map((clause) => (
          <ClauseCard key={clause.clause_id} clause={clause} />
        ))}
      </div>
    </section>
  );
}
