import { useState } from "react";
import { Check, Copy, Download } from "lucide-react";
import ReactMarkdown from "react-markdown";

interface FinalReportProps {
  markdown: string;
}

export function FinalReport({ markdown }: FinalReportProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    if (!navigator.clipboard) return;
    await navigator.clipboard.writeText(markdown);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  function handleDownload() {
    const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "contract-risk-report.md";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <section className="rl-report">
      <div className="rl-report__header">
        <p className="rl-section__eyebrow" style={{ margin: 0 }}>
          generated automatically
        </p>
        <div className="rl-report__actions">
          <button type="button" className="rl-button" onClick={() => void handleCopy()}>
            {copied ? <Check size={14} /> : <Copy size={14} />}
            <span>{copied ? "Copied" : "Copy markdown"}</span>
          </button>
          <button type="button" className="rl-button" onClick={handleDownload}>
            <Download size={14} />
            <span>Export .md</span>
          </button>
        </div>
      </div>
      <ReactMarkdown>{markdown}</ReactMarkdown>
      <p className="rl-report__disclaimer">
        always consult a qualified legal professional before signing
      </p>
    </section>
  );
}
