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

  return (
    <main className="app-shell">
      <section className="hero-panel">
        <div className="hero-panel__copy">
          <p className="eyebrow">Contract Analyzer</p>
          <h1>Scan contract risk before you sign.</h1>
          <p className="hero-panel__lede">
            Upload a PDF to inspect clause risk, surface contradictions, and
            review the generated report in one focused flow.
          </p>
        </div>

        <div className="hero-panel__notes">
          <div className="note-card">
            <span>Mock-first workflow</span>
            <strong>Sample analysis is wired through the upload flow.</strong>
          </div>
          <div className="note-card">
            <span>Validation</span>
            <strong>
              PDF only, up to 10MB, with distinct error messaging.
            </strong>
          </div>
        </div>
      </section>

      {state.error ? <ErrorBanner error={state.error} /> : null}

      {isUploading ? <LoadingState fileName={state.sourceFileName} /> : null}

      {result ? (
        <ResultsLayout
          result={result}
          fileName={state.sourceFileName}
          onReset={reset}
        />
      ) : !isUploading ? (
        <UploadDropzone onFileSelected={analyzeFile} isBusy={isUploading} />
      ) : null}
    </main>
  );
}

export default App;
