import { motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowRight,
  Download,
  FileText,
  GitCompare,
  MessageSquare,
  ShieldAlert,
  Sparkles,
  UploadCloud,
} from "lucide-react";

interface LandingPageProps {
  onStartAnalyze: () => void;
  onTrySample: () => void;
}

const FEATURES = [
  {
    icon: ShieldAlert,
    title: "Clause-by-Clause Risk Scoring",
    description:
      "Every clause is extracted verbatim, categorized, and scored 1–5 against legal policy baselines with concise reasoning.",
  },
  {
    icon: AlertTriangle,
    title: "Cross-Clause Contradiction Audit",
    description:
      "Detects numerical and logical conflicts across separate sections—like mismatched notice windows or conflicting caps.",
  },
  {
    icon: GitCompare,
    title: "Word-Level Redline Diffs",
    description:
      "Auto-rewrite risky clauses into balanced alternatives and inspect exact additions and deletions inline.",
  },
  {
    icon: MessageSquare,
    title: "Grounded Contract Chat",
    description:
      "Ask multi-turn follow-up questions anchored strictly to your uploaded agreement text.",
  },
  {
    icon: Sparkles,
    title: "Live Pipeline Progress",
    description:
      "Stream real-time progress across PDF extraction, segmentation, risk scoring, contradiction checks, and report writing.",
  },
  {
    icon: Download,
    title: "Exportable Risk Reports",
    description:
      "Copy or download a structured Markdown summary report covering executive findings, high-risk clauses, and safe terms.",
  },
];

const FAQS = [
  {
    q: "Is Contract Lens a replacement for a lawyer?",
    a: "No. Contract Lens surfaces potential risks, conflicting terms, and suggested rewrites for informational review only. Always consult a qualified attorney before signing binding agreements.",
  },
  {
    q: "What kinds of PDFs work best?",
    a: "Text-based PDFs with selectable text under 4.5 MB on Vercel (10 MB locally). Purely image-scanned PDFs without an embedded text layer are rejected during ingestion.",
  },
  {
    q: "How is my contract data handled?",
    a: "Extracted text is sent to the configured LLM provider to generate clauses, scores, and chat answers. Session text is held in bounded, TTL-expiring server memory and is not written to a permanent user database yet.",
  },
  {
    q: "Can I test it without uploading my own contract?",
    a: "Yes—click Explore Sample Report to inspect a full 17-clause consulting agreement analysis with zero API calls.",
  },
];

export function LandingPage({ onStartAnalyze, onTrySample }: LandingPageProps) {
  return (
    <div className="landing">
      <section className="landing-hero">
        <motion.div
          className="landing-hero__copy"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
        >
          <span className="landing-pill">Automated Contract Review</span>
          <h1>Spot risky clauses and hidden conflicts before you sign.</h1>
          <p className="landing-hero__subtitle">
            Upload any text-based contract PDF. Contract Lens extracts every clause verbatim,
            scores legal risk, catches cross-clause contradictions, and drafts word-level redlines
            in seconds.
          </p>

          <div className="landing-hero__actions">
            <button
              type="button"
              className="rl-button rl-button--primary landing-cta"
              onClick={onStartAnalyze}
            >
              <UploadCloud size={16} />
              <span>Analyze a Contract</span>
              <ArrowRight size={15} />
            </button>
            <button
              type="button"
              className="rl-button landing-cta"
              onClick={onTrySample}
            >
              <FileText size={16} />
              <span>Explore Sample Report</span>
            </button>
          </div>

          <p className="landing-hero__note">
            No signup required during beta · Supports selectable-text PDFs
          </p>
        </motion.div>

        <motion.aside
          className="landing-preview"
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.45, delay: 0.1 }}
          aria-label="Sample analysis preview"
        >
          <div className="landing-preview__header">
            <span className="clause-ledger__label">Sample Flag · Clause 07</span>
            <span className="risk-badge risk-badge--high">4</span>
          </div>
          <h3>Indemnification for Damages, Taxes and Contributions</h3>
          <p className="landing-preview__quote">
            “CONSULTANT shall exonerate, indemnify, defend, and hold harmless the COMMISSION from
            and against any and all claims, losses, damages, or liability…”
          </p>
          <div className="landing-preview__diff">
            <span className="clause-type-tag">Suggested Redline</span>
            <p>
              <del className="diff-remove">any and all claims, losses, or unlimited liability</del>{" "}
              <ins className="diff-add">
                direct third-party claims up to the total fees paid under this Agreement
              </ins>
            </p>
          </div>
        </motion.aside>
      </section>

      <section className="landing-section">
        <p className="rl-section__eyebrow">how it works</p>
        <h2 className="landing-section__title">Three steps from PDF to redlined review</h2>
        <div className="landing-steps">
          <article className="landing-step">
            <span className="landing-step__num">01</span>
            <h3>Upload PDF</h3>
            <p>Validate file size and extract clean layout-preserving text via PyMuPDF.</p>
          </article>
          <article className="landing-step">
            <span className="landing-step__num">02</span>
            <h3>Audit & Score</h3>
            <p>Segment clauses, score risk 1–5, and cross-check conflicting terms across sections.</p>
          </article>
          <article className="landing-step">
            <span className="landing-step__num">03</span>
            <h3>Redline & Ask</h3>
            <p>Generate balanced clause rewrites with inline diffs, ask chat questions, or export `.md`.</p>
          </article>
        </div>
      </section>

      <section className="landing-section">
        <p className="rl-section__eyebrow">capabilities</p>
        <h2 className="landing-section__title">Built for fast, transparent contract audits</h2>
        <div className="landing-grid">
          {FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <article key={feature.title} className="landing-card">
                <div className="landing-card__icon">
                  <Icon size={20} />
                </div>
                <h3>{feature.title}</h3>
                <p>{feature.description}</p>
              </article>
            );
          })}
        </div>
      </section>

      <section className="landing-section">
        <p className="rl-section__eyebrow">faq</p>
        <h2 className="landing-section__title">Common questions</h2>
        <div className="landing-faq">
          {FAQS.map((item) => (
            <article key={item.q} className="landing-faq__item">
              <h3>{item.q}</h3>
              <p>{item.a}</p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
