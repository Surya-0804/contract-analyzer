import ReactMarkdown from "react-markdown";

interface FinalReportProps {
  markdown: string;
}

export function FinalReport({ markdown }: FinalReportProps) {
  return (
    <section className="rl-report">
      <p className="rl-section__eyebrow">generated automatically</p>
      <ReactMarkdown>{markdown}</ReactMarkdown>
      <p className="rl-report__disclaimer">
        always consult a qualified legal professional before signing
      </p>
    </section>
  );
}
