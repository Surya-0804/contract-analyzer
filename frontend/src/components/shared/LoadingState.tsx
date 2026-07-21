import { Loader2 } from "lucide-react";

interface LoadingStateProps {
  fileName: string | null;
}

export function LoadingState({ fileName }: LoadingStateProps) {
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
    </section>
  );
}
