import { useMemo, useState } from "react";
import type { Clause } from "../../types/contract";
import { ClauseEntry } from "./ClauseEntry";
import { ClauseLedgerRow } from "./ClauseLedgerRow";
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

  const defaultExpandedIds = useMemo(
    () => sortedClauses.slice(0, 2).map((clause) => clause.clause_id),
    [sortedClauses],
  );
  const [expandedIds, setExpandedIds] = useState<number[]>(defaultExpandedIds);

  function toggleClause(clauseId: number) {
    setExpandedIds((current) =>
      current.includes(clauseId)
        ? current.filter((id) => id !== clauseId)
        : [...current, clauseId],
    );
  }

  if (sortedClauses.length === 0) {
    return (
      <EmptyState
        title="No clauses detected"
        description="When the backend returns no clauses, this panel will stay in a safe empty state."
      />
    );
  }

  return (
    <section className="rl-section">
      <p className="rl-section__eyebrow">clauses, ranked by risk</p>
      <div className="clause-list">
        {sortedClauses.map((clause) => {
          const expanded = expandedIds.includes(clause.clause_id);

          return expanded ? (
            <ClauseEntry
              key={clause.clause_id}
              clause={clause}
              onToggle={() => toggleClause(clause.clause_id)}
            />
          ) : (
            <ClauseLedgerRow
              key={clause.clause_id}
              clause={clause}
              expanded={expanded}
              onToggle={() => toggleClause(clause.clause_id)}
            />
          );
        })}
      </div>
    </section>
  );
}
