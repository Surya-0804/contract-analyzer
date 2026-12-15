import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FileText, AlertTriangle, ShieldAlert, RefreshCw, MessageSquare } from "lucide-react";
import "./App.css";
import { ErrorBanner } from "./components/shared/ErrorBanner";
import { LoadingState } from "./components/shared/LoadingState";
import { ResultsLayout } from "./components/results/ResultsLayout";
import { UploadDropzone } from "./components/upload/UploadDropzone";
import { ChatSidebar } from "./components/chat/ChatSidebar";
import { SiteNav } from "./components/layout/SiteNav";
import { SiteFooter } from "./components/layout/SiteFooter";
import { LandingPage } from "./components/pages/LandingPage";
import { PricingPage } from "./components/pages/PricingPage";
import { LegalPage } from "./components/pages/LegalPage";
import { useAnalysis } from "./hooks/useAnalysis";
import { useRoute } from "./hooks/useRoute";

function App() {
  const { route, navigate } = useRoute();
  const { state, analyzeFile, loadSample, reset } = useAnalysis();
  const [isChatOpen, setIsChatOpen] = useState(false);
  const isUploading = state.status === "uploading";
  const result = state.status === "success" ? state.result : null;
  const isSampleDemo = Boolean(result && !result.session_id);
  const fileName = state.sourceFileName ?? "Contract Lens";
  const highRiskCount = result
    ? result.clauses.filter((clause) => clause.risk_score >= 4).length
    : 0;

  function handleStartAnalyze() {
    setIsChatOpen(false);
    reset();
    navigate("/app");
  }

  function handleTrySample() {
    setIsChatOpen(false);
    loadSample();
    navigate("/app");
  }

  return (
    <motion.main
      className="rl-page"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.45 }}
    >
      <SiteNav currentRoute={route} onNavigate={navigate} />

      {route === "/" ? (
        <LandingPage onStartAnalyze={handleStartAnalyze} onTrySample={handleTrySample} />
      ) : route === "/pricing" ? (
        <PricingPage onStartAnalyze={handleStartAnalyze} />
      ) : route === "/privacy" || route === "/terms" ? (
        <LegalPage kind={route === "/privacy" ? "privacy" : "terms"} onBackToAnalyzer={() => navigate("/app")} />
      ) : (
        <>
          <section className="rl-header">
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
            >
              <p className="rl-header__eyebrow">Contract Lens</p>
              <h1>{fileName}</h1>
              <p className="rl-header__subtitle">
                {state.status === "success"
                  ? isSampleDemo
                    ? "interactive sample report — upload your own pdf to run a live ai audit and contract chat"
                    : "reviewed automatically, not legal advice"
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
                  onClick={() => {
                    setIsChatOpen(false);
                    reset();
                  }}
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

            {isUploading ? (
              <LoadingState fileName={state.sourceFileName} progress={state.progress} />
            ) : null}

            {result ? (
              <ResultsLayout result={result} />
            ) : !isUploading ? (
              <UploadDropzone
                onFileSelected={analyzeFile}
                onLoadSample={loadSample}
                isBusy={isUploading}
              />
            ) : null}
          </motion.div>

          <AnimatePresence>
            {result && result.session_id && !isChatOpen && (
              <motion.button
                className="chat-fab"
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0, opacity: 0 }}
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={() => setIsChatOpen(true)}
                aria-label="Open Chat"
              >
                <MessageSquare size={24} />
              </motion.button>
            )}
          </AnimatePresence>

          {result && result.session_id && (
            <ChatSidebar
              key={result.session_id}
              sessionId={result.session_id}
              isOpen={isChatOpen}
              onClose={() => setIsChatOpen(false)}
            />
          )}
        </>
      )}

      <SiteFooter onNavigate={navigate} />
    </motion.main>
  );
}

export default App;
