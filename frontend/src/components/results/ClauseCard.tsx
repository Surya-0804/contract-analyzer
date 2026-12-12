import { motion, AnimatePresence } from "framer-motion";
import { Info, AlertCircle, AlertTriangle } from "lucide-react";
import type { Clause } from "../../types/contract";
import { RiskBadge } from "./RiskBadge";
import { ClauseRewrite } from "./ClauseRewrite";

interface ClauseCardProps {
  clause: Clause;
  expanded: boolean;
  onToggle: () => void;
}

export function ClauseCard({ clause, expanded, onToggle }: ClauseCardProps) {
  const isHighRisk = clause.risk_score >= 4;
  const isMidRisk = clause.risk_score === 3;
  const toneClass = isHighRisk ? "clause-tone-red" : isMidRisk ? "clause-tone-amber" : "clause-tone-green";
  const NoteIcon = isHighRisk ? AlertCircle : isMidRisk ? AlertTriangle : Info;

  return (
    <motion.div layout className="clause-card">
      <button
        className="clause-ledger"
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
      >
        <div className="clause-ledger__meta">
          <div className="clause-ledger__top">
            <p className="clause-ledger__label">
              clause {String(clause.clause_id).padStart(2, "0")}
            </p>
            <span className="clause-type-tag">
              {clause.clause_type.replaceAll("_", " ")}
            </span>
          </div>
          <h3 className={expanded ? toneClass : ""} style={!expanded ? { color: "var(--rl-ink)" } : {}}>
            {clause.heading}
          </h3>
        </div>
        <div className="clause-ledger__right">
          <RiskBadge score={clause.risk_score} />
        </div>
      </button>

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: "easeInOut" }}
            style={{ overflow: "hidden" }}
          >
            <div className="clause-entry__body">
              <p className="clause-entry__text">{clause.raw_text}</p>

              <div className={`clause-entry__note ${toneClass}`}>
                <NoteIcon className="clause-entry__note-icon" size={18} />
                <p>{clause.risk_reasoning}</p>
              </div>

              {(isHighRisk || isMidRisk) && (
                <ClauseRewrite clause={clause} />
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
