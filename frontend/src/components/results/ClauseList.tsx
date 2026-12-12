import { useMemo, useState } from "react";
import type { Clause, ClauseType } from "../../types/contract";
import { ClauseCard } from "./ClauseCard";
import { EmptyState } from "../shared/EmptyState";
import { motion } from "framer-motion";
import { Search } from "lucide-react";

interface ClauseListProps {
  clauses: Clause[];
}

type RiskFilter = "all" | "high" | "medium" | "low";

export function ClauseList({ clauses }: ClauseListProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [riskFilter, setRiskFilter] = useState<RiskFilter>("all");
  const [typeFilter, setTypeFilter] = useState<ClauseType | "all">("all");

  const sortedClauses = useMemo(() => {
    return [...clauses].sort((left, right) => {
      if (right.risk_score !== left.risk_score) {
        return right.risk_score - left.risk_score;
      }
      return left.clause_id - right.clause_id;
    });
  }, [clauses]);

  const availableTypes = useMemo(() => {
    return Array.from(new Set(clauses.map((clause) => clause.clause_type)));
  }, [clauses]);

  const filteredClauses = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return sortedClauses.filter((clause) => {
      if (riskFilter === "high" && clause.risk_score < 4) return false;
      if (riskFilter === "medium" && clause.risk_score !== 3) return false;
      if (riskFilter === "low" && clause.risk_score > 2) return false;
      if (typeFilter !== "all" && clause.clause_type !== typeFilter) return false;
      if (query) {
        const haystack = `${clause.heading} ${clause.raw_text} ${clause.risk_reasoning}`.toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });
  }, [sortedClauses, riskFilter, typeFilter, searchQuery]);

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

  function toggleExpandAll() {
    const visibleIds = filteredClauses.map((clause) => clause.clause_id);
    const allExpanded = visibleIds.length > 0 && visibleIds.every((id) => expandedIds.includes(id));
    setExpandedIds(allExpanded ? [] : visibleIds);
  }

  if (sortedClauses.length === 0) {
    return (
      <EmptyState
        title="No clauses detected"
        description="When the backend returns no clauses, this panel will stay in a safe empty state."
      />
    );
  }

  const allVisibleExpanded =
    filteredClauses.length > 0 &&
    filteredClauses.every((clause) => expandedIds.includes(clause.clause_id));

  return (
    <section className="rl-section">
      <div className="clause-toolbar">
        <p className="rl-section__eyebrow" style={{ margin: 0 }}>
          clauses, ranked by risk ({filteredClauses.length}/{sortedClauses.length})
        </p>

        <div className="clause-toolbar__controls">
          <label className="clause-search">
            <Search size={14} />
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search clauses..."
              aria-label="Search clauses"
            />
          </label>

          <select
            className="clause-select"
            value={riskFilter}
            onChange={(event) => setRiskFilter(event.target.value as RiskFilter)}
            aria-label="Filter by risk level"
          >
            <option value="all">All risks</option>
            <option value="high">High risk (4–5)</option>
            <option value="medium">Medium risk (3)</option>
            <option value="low">Low risk (1–2)</option>
          </select>

          <select
            className="clause-select"
            value={typeFilter}
            onChange={(event) => setTypeFilter(event.target.value as ClauseType | "all")}
            aria-label="Filter by clause type"
          >
            <option value="all">All categories</option>
            {availableTypes.map((clauseType) => (
              <option key={clauseType} value={clauseType}>
                {clauseType.replaceAll("_", " ")}
              </option>
            ))}
          </select>

          <button type="button" className="rl-button" onClick={toggleExpandAll}>
            {allVisibleExpanded ? "Collapse all" : "Expand all"}
          </button>
        </div>
      </div>

      {filteredClauses.length === 0 ? (
        <EmptyState
          title="No clauses match your filters"
          description="Try clearing the search query or selecting a different risk or category filter."
        />
      ) : (
        <div className="clause-list">
          {filteredClauses.map((clause, idx) => (
            <motion.div
              key={clause.clause_id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.04 + 0.1 }}
            >
              <ClauseCard
                clause={clause}
                expanded={expandedIds.includes(clause.clause_id)}
                onToggle={() => toggleClause(clause.clause_id)}
              />
            </motion.div>
          ))}
        </div>
      )}
    </section>
  );
}
