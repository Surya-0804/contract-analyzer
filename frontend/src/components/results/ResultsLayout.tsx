import type { AnalysisResult } from "../../types/contract";
import { ClauseList } from "./ClauseList";
import { ContradictionPanel } from "./ContradictionPanel";
import { FinalReport } from "./FinalReport";

interface ResultsLayoutProps {
  result: AnalysisResult;
}

export function ResultsLayout({ result }: ResultsLayoutProps) {

  return (
    <section className="rl-results">
      <ClauseList key={result.session_id ?? result.total} clauses={result.clauses} />
      <ContradictionPanel contradictions={result.contradictions} />
      <FinalReport markdown={result.final_report} />
    </section>
  );
}
