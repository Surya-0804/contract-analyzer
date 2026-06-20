import type { AnalysisError } from "../../types/contract";

interface ErrorBannerProps {
  error: AnalysisError;
}

export function ErrorBanner({ error }: ErrorBannerProps) {
  return (
    <aside className={`rl-error rl-error--${error.code}`}>
      <div>
        <p className="rl-section__eyebrow">upload error</p>
        <h2>
          {error.code === "network" ? "network issue" : `code ${error.code}`}
        </h2>
      </div>
      <p>{error.message}</p>
    </aside>
  );
}
