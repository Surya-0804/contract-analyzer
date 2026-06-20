import type { AnalysisResult } from "../../types/contract";
import { ClauseList } from "./ClauseList";
import { ContradictionPanel } from "./ContradictionPanel";
import { FinalReport } from "./FinalReport";

interface ResultsLayoutProps {
  result: AnalysisResult;
  fileName: string | null;
  onReset: () => void;
}

function countHighRiskClauses(result: AnalysisResult): number {
  return result.clauses.filter((clause) => clause.risk_score >= 4).length;
}

export function ResultsLayout({
  result,
  fileName,
  onReset,
}: ResultsLayoutProps) {
  const highRiskCount = countHighRiskClauses(result);

  return (
    <div className="results-layout">
      <section className="summary-banner">
        <div>
          <p className="eyebrow">Analysis complete</p>
          <h2>{fileName ?? "Contract PDF"} is ready for review</h2>
          <p>
            Clauses are ranked by risk, contradictions are isolated, and the
            generated report is ready to scan.
          </p>
        </div>
        <button
          className="button button--secondary"
          type="button"
          onClick={onReset}
        >
          Analyze another PDF
        </button>
      </section>

      <section className="metric-grid" aria-label="analysis summary">
        <article className="metric-card">
          <span>Total clauses</span>
          <strong>{result.total}</strong>
        </article>
        <article className="metric-card">
          <span>High-risk clauses</span>
          <strong>{highRiskCount}</strong>
        </article>
        <article className="metric-card">
          <span>Contradictions</span>
          <strong>{result.contradictions.length}</strong>
        </article>
      </section>

      <div className="results-grid">
        <ClauseList clauses={result.clauses} />
        <ContradictionPanel contradictions={result.contradictions} />
        <FinalReport markdown={result.final_report} />
      </div>
    </div>
  );
}
