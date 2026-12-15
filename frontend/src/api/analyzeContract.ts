import type { AnalysisResult, AnalysisError, RewriteResponse, ChatResponse } from "../types/contract";


const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;

export class ApiError extends Error {
  code: AnalysisError["code"];

  constructor(code: AnalysisError["code"], message: string) {
    super(message);
    this.name = "ApiError";
    this.code = code;
  }
}

export function validatePdfFile(file: File): void {
  const isPdfMimeType = file.type === "application/pdf";
  const isPdfExtension = file.name.toLowerCase().endsWith(".pdf");

  if (!isPdfMimeType && !isPdfExtension) {
    throw new ApiError(
      400,
      "This file isn't a PDF. Upload a .pdf file with selectable text under 10MB.",
    );
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new ApiError(
      400,
      "This PDF is larger than 10MB. Please upload a smaller file.",
    );
  }
}

async function readErrorDetail(response: Response): Promise<string | null> {
  try {
    const data = (await response.json()) as { detail?: unknown };
    return typeof data.detail === "string" && data.detail.trim() ? data.detail : null;
  } catch {
    return null;
  }
}

export async function analyzeContract(file: File): Promise<AnalysisResult> {
  validatePdfFile(file);

  const formData = new FormData();
  formData.append("file", file);

  try {
    const response = await fetch("/api/v1/analyze", {
      method: "POST",
      body: formData,
    });

    if (!response.ok) {
      const detail = await readErrorDetail(response);
      if (response.status === 400 || response.status === 413 || response.status === 422) {
        throw new ApiError(
          400,
          detail ?? "This PDF couldn't be read. Make sure it's a text-based PDF, under 10MB, with selectable text.",
        );
      }
      if (response.status === 503 || response.status === 429) {
        throw new ApiError(
          503,
          detail ?? "The analysis service is busy right now. Please retry shortly.",
        );
      }
      throw new ApiError(
        502,
        detail ?? "The analysis service returned an unexpected response. Try again in a moment.",
      );
    }

    return (await response.json()) as AnalysisResult;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    throw new ApiError("network", "Couldn't reach the server. Check your connection and try again.");
  }
}

export async function rewriteClause(clauseText: string, riskReasoning: string): Promise<RewriteResponse> {
  try {
    const response = await fetch("/api/v1/rewrite", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ clause_text: clauseText, risk_reasoning: riskReasoning }),
    });

    if (!response.ok) {
      throw new ApiError(502, "The rewrite service returned an unexpected response. Try again in a moment.");
    }

    return (await response.json()) as RewriteResponse;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    throw new ApiError("network", "Couldn't reach the server. Check your connection and try again.");
  }
}

export async function sendChatMessage(sessionId: string, question: string): Promise<string> {
  try {
    const response = await fetch("/api/v1/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ session_id: sessionId, question }),
    });

    if (!response.ok) {
      if (response.status === 404) {
        throw new ApiError(400, "Session expired. Please analyze the contract again.");
      }
      throw new ApiError(502, "The chat service returned an unexpected response.");
    }

    const data = await response.json() as ChatResponse;
    return data.answer;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError("network", "Couldn't reach the server. Check your connection and try again.");
  }
}
