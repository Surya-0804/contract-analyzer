import { motion } from "framer-motion";
import { FileText, AlertTriangle, ShieldAlert, RefreshCw } from "lucide-react";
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
    <motion.main
      className="rl-page"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.6 }}
    >
      <section className="rl-header">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
        >
          <p className="rl-header__eyebrow">contract review</p>
          <h1>{fileName}</h1>
          <p className="rl-header__subtitle">
            {state.status === "success"
              ? "reviewed automatically, not legal advice"
              : "upload a text-based pdf to surface clause risk, contradictions, and the generated report"}
          </p>
        </motion.div>

        {result ? (
          <motion.div
            className="rl-stats"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
          >
            <div className="rl-stat">
              <div style={{ display: "flex", alignItems: "center", gap: "8px", color: "var(--rl-ink-muted)" }}>
                <FileText size={16} />
                <p>total clauses</p>
              </div>
              <strong>{result.total}</strong>
            </div>
            <div className="rl-stat rl-stat--accent">
              <div style={{ display: "flex", alignItems: "center", gap: "8px", color: "var(--rl-red)" }}>
                <ShieldAlert size={16} />
                <p>high risk</p>
              </div>
              <strong>{highRiskCount}</strong>
            </div>
            <div className="rl-stat rl-stat--warning">
              <div style={{ display: "flex", alignItems: "center", gap: "8px", color: "var(--rl-amber)" }}>
                <AlertTriangle size={16} />
                <p>contradictions</p>
              </div>
              <strong>{result.contradictions.length}</strong>
            </div>
            <button
              className="rl-button rl-button--primary"
              style={{ marginLeft: "auto", alignSelf: "flex-start", marginTop: "8px" }}
              type="button"
              onClick={reset}
            >
              <RefreshCw size={14} />
              analyze another pdf
            </button>
          </motion.div>
        ) : null}
      </section>

      <motion.div
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5, delay: 0.2 }}
      >
        {state.error ? <ErrorBanner error={state.error} /> : null}

        {isUploading ? <LoadingState fileName={state.sourceFileName} /> : null}

        {result ? (
          <ResultsLayout result={result} />
        ) : !isUploading ? (
          <UploadDropzone onFileSelected={analyzeFile} isBusy={isUploading} />
        ) : null}
      </motion.div>
    </motion.main>
  );
}

export default App;
