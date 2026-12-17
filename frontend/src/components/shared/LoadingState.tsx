import { CheckCircle2, Loader2, RefreshCw, SkipForward } from "lucide-react";
import type { AnalysisProgressStep } from "../../types/contract";

interface LoadingStateProps {
  fileName: string | null;
  progress?: AnalysisProgressStep[];
}

const STEP_LABELS: Record<string, string> = {
  ingest: "Extracting PDF text",
  segment: "Segmenting clauses",
  evaluate: "Scoring clause risk",
  contradict: "Checking contradictions",
  report: "Generating report",
};

export function LoadingState({ fileName, progress = [] }: LoadingStateProps) {
  return (
    <section className="rl-loading" aria-live="polite">
      <Loader2 className="spinner" style={{ border: "none", width: 48, height: 48, color: "var(--rl-red)" }} size={48} />
      <div>
        <p className="rl-section__eyebrow" style={{ textAlign: "center" }}>analyzing pdf</p>
        <h2 style={{ fontSize: "20px", fontWeight: 600, marginBottom: "8px" }}>Reading clauses and scoring risk</h2>
        <p style={{ color: "var(--rl-ink-muted)" }}>
          {fileName
            ? `${fileName} is being processed.`
            : "Your document is being processed."}
        </p>
      </div>
      {progress.length > 0 && (
        <ul className="rl-loading__steps">
          {progress.map((item) => (
            <li key={item.step} className={`rl-loading__step is-${item.status}`}>
              {item.status === "completed" ? (
                <CheckCircle2 size={16} />
              ) : item.status === "skipped" ? (
                <SkipForward size={16} />
              ) : item.status === "retry" ? (
                <RefreshCw size={16} className="spinner" style={{ border: "none", width: 16, height: 16 }} />
              ) : (
                <Loader2 size={16} className="spinner" style={{ border: "none", width: 16, height: 16 }} />
              )}
              <span>{STEP_LABELS[item.step] ?? item.step}</span>
              <span className="rl-loading__detail">{item.detail}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
