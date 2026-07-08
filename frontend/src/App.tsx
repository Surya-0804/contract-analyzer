import "./App.css";
import { ErrorBanner } from "./components/shared/ErrorBanner";
import { LoadingState } from "./components/shared/LoadingState";
import { ResultsLayout } from "./components/results/ResultsLayout";
import { UploadDropzone } from "./components/upload/UploadDropzone";
import { useAnalysis } from "./hooks/useAnalysis";

function App() {
  const { state, analyzeFile, reset } = useAnalysis();
  const isUploading = state.status === "uploading";
  const result = state.status === "success" ? state.result : null;
  const fileName = state.sourceFileName ?? "contract review";
  const highRiskCount = result
    ? result.clauses.filter((clause) => clause.risk_score >= 4).length
    : 0;

  return (
    <main className="rl-page">
      <section className="rl-header">
        <p className="rl-header__eyebrow">contract review</p>
        <h1>{fileName}</h1>
        <p className="rl-header__subtitle">
          {state.status === "success"
            ? "reviewed automatically, not legal advice"
            : "upload a text-based pdf to surface clause risk, contradictions, and the generated report"}
        </p>

        {result ? (
          <div className="rl-stats">
            <div className="rl-stat">
              <p>total clauses</p>
              <strong>{result.total}</strong>
            </div>
            <div className="rl-stat rl-stat--accent">
              <p>high risk</p>
              <strong>{highRiskCount}</strong>
            </div>
            <div className="rl-stat rl-stat--warning">
              <p>contradictions</p>
              <strong>{result.contradictions.length}</strong>
            </div>
            <button className="rl-button" type="button" onClick={reset}>
              analyze another pdf
            </button>
          </div>
        ) : null}
      </section>

      {state.error ? <ErrorBanner error={state.error} /> : null}

      {isUploading ? <LoadingState fileName={state.sourceFileName} /> : null}

      {result ? (
        <ResultsLayout result={result} />
      ) : !isUploading ? (
        <UploadDropzone onFileSelected={analyzeFile} isBusy={isUploading} />
      ) : null}
    </main>
  );
}

export default App;
