export type ClauseType =
  | "Non_Compete"
  | "Notice_Period"
  | "IP_Assignment"
  | "Lock_In"
  | "Compensation"
  | "Liability"
  | "Other";

export interface Clause {
  clause_id: number;
  heading: string;
  raw_text: string;
  clause_type: ClauseType;
  risk_score: 1 | 2 | 3 | 4 | 5;
  risk_reasoning: string;
}

export interface AnalysisResult {
  clauses: Clause[];
  contradictions: string[];
  final_report: string;
  total: number;
  session_id?: string;
}

export interface ChatResponse {
  answer: string;
}

export interface RewriteResponse {
  rewritten_text: string;
  explanation: string;
}

export type AnalysisErrorCode = 400 | 429 | 502 | 503 | "network";

export interface AnalysisError {
  code: AnalysisErrorCode;
  message: string;
}

export interface AnalysisProgressStep {
  step: string;
  status: "started" | "completed" | "retry" | "skipped";
  detail: string;
}

export interface AnalysisState {
  status: "idle" | "uploading" | "success" | "error";
  result: AnalysisResult | null;
  error: AnalysisError | null;
  sourceFileName: string | null;
  progress: AnalysisProgressStep[];
}
