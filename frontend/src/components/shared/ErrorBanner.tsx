import type { AnalysisError } from "../../types/contract";
import { AlertCircle } from "lucide-react";

interface ErrorBannerProps {
  error: AnalysisError;
}

export function ErrorBanner({ error }: ErrorBannerProps) {
  return (
    <aside className={`rl-error rl-error--${error.code}`}>
      <AlertCircle className="rl-error-icon" size={24} />
      <div>
        <p className="rl-section__eyebrow">upload error</p>
        <h2 style={{ fontSize: "18px", fontWeight: 600, marginBottom: "4px" }}>
          {error.code === "network" ? "network issue" : `code ${error.code}`}
        </h2>
        <p style={{ color: "var(--rl-ink-muted)" }}>{error.message}</p>
      </div>
    </aside>
  );
}
