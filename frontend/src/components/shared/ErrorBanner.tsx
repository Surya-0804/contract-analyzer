import type { AnalysisError } from "../../types/contract";

interface ErrorBannerProps {
  error: AnalysisError;
}

export function ErrorBanner({ error }: ErrorBannerProps) {
  return (
    <aside className={`error-banner error-banner--${error.code}`}>
      <div>
        <p className="eyebrow">Upload error</p>
        <h2>
          {error.code === "network" ? "Network issue" : `Code ${error.code}`}
        </h2>
      </div>
      <p>{error.message}</p>
    </aside>
  );
}
