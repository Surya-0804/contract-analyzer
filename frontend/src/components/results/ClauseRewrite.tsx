import { useState } from "react";
import { motion } from "framer-motion";
import { Check, Loader2, Sparkles } from "lucide-react";
import { rewriteClause } from "../../api/analyzeContract";
import type { Clause, RewriteResponse } from "../../types/contract";
import "./ClauseRewrite.css";

interface ClauseRewriteProps {
  clause: Clause;
}

export function ClauseRewrite({ clause }: ClauseRewriteProps) {
  const [isRewriting, setIsRewriting] = useState(false);
  const [result, setResult] = useState<RewriteResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleRewrite = async () => {
    setIsRewriting(true);
    setError(null);
    try {
      const res = await rewriteClause(clause.raw_text, clause.risk_reasoning);
      setResult(res);
    } catch (err: any) {
      setError(err.message || "Failed to rewrite clause");
    } finally {
      setIsRewriting(false);
    }
  };

  if (result) {
    return (
      <motion.div
        className="clause-rewrite-result"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="rewrite-header">
          <Check size={18} className="success-icon" />
          <h4>Safer Alternative</h4>
        </div>
        <p className="rewritten-text">{result.rewritten_text}</p>
        <div className="rewrite-explanation">
          <strong>Why it's better:</strong> {result.explanation}
        </div>
      </motion.div>
    );
  }

  return (
    <div className="clause-rewrite-action">
      {error && <p className="rewrite-error">{error}</p>}
      <button
        className="rewrite-btn"
        onClick={handleRewrite}
        disabled={isRewriting}
      >
        {isRewriting ? (
          <Loader2 size={16} className="spinner" />
        ) : (
          <Sparkles size={16} />
        )}
        <span>{isRewriting ? "Rewriting..." : "Auto-Rewrite Clause"}</span>
      </button>
    </div>
  );
}
