import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Check, Copy, Loader2, Sparkles } from "lucide-react";
import { rewriteClause } from "../../api/analyzeContract";
import type { Clause, RewriteResponse } from "../../types/contract";
import { computeWordDiff } from "../../utils/textDiff";
import "./ClauseRewrite.css";

interface ClauseRewriteProps {
  clause: Clause;
}

export function ClauseRewrite({ clause }: ClauseRewriteProps) {
  const [isRewriting, setIsRewriting] = useState(false);
  const [result, setResult] = useState<RewriteResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<"diff" | "clean">("diff");
  const [copied, setCopied] = useState(false);

  const diffTokens = useMemo(() => {
    if (!result) return [];
    return computeWordDiff(clause.raw_text, result.rewritten_text);
  }, [clause.raw_text, result]);

  const handleRewrite = async () => {
    setIsRewriting(true);
    setError(null);
    try {
      const res = await rewriteClause(clause.raw_text, clause.risk_reasoning);
      setResult(res);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to rewrite clause");
    } finally {
      setIsRewriting(false);
    }
  };

  const handleCopy = async () => {
    if (!result || !navigator.clipboard) return;
    await navigator.clipboard.writeText(result.rewritten_text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  if (result) {
    return (
      <motion.div
        className="clause-rewrite-result"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="rewrite-header">
          <div className="rewrite-header__title">
            <Check size={18} className="success-icon" />
            <h4>Safer Alternative</h4>
          </div>
          <div className="rewrite-header__actions">
            <button
              type="button"
              className={`rewrite-tab ${viewMode === "diff" ? "is-active" : ""}`}
              onClick={() => setViewMode("diff")}
            >
              Redline Diff
            </button>
            <button
              type="button"
              className={`rewrite-tab ${viewMode === "clean" ? "is-active" : ""}`}
              onClick={() => setViewMode("clean")}
            >
              Clean Text
            </button>
            <button
              type="button"
              className="rewrite-copy-btn"
              onClick={() => void handleCopy()}
              aria-label="Copy rewritten clause"
            >
              {copied ? <Check size={14} /> : <Copy size={14} />}
              <span>{copied ? "Copied" : "Copy"}</span>
            </button>
          </div>
        </div>

        {viewMode === "diff" ? (
          <p className="rewritten-text rewritten-text--diff">
            {diffTokens.map((token, idx) => {
              if (token.type === "add") {
                return (
                  <ins key={idx} className="diff-add">
                    {token.text}
                  </ins>
                );
              }
              if (token.type === "remove") {
                return (
                  <del key={idx} className="diff-remove">
                    {token.text}
                  </del>
                );
              }
              return <span key={idx}>{token.text}</span>;
            })}
          </p>
        ) : (
          <p className="rewritten-text">{result.rewritten_text}</p>
        )}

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
        type="button"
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
