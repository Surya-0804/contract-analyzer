import type {
  AnalysisError,
  AnalysisErrorCode,
  AnalysisProgressStep,
  AnalysisResult,
  ChatResponse,
  RewriteResponse,
} from "../types/contract";


function resolveMaxUploadBytes(): number {
  const env = (import.meta as { env?: Record<string, string | boolean | undefined> }).env;
  const raw = env?.VITE_MAX_UPLOAD_BYTES;
  if (typeof raw === "string") {
    const parsed = Number(raw);
    if (Number.isFinite(parsed) && parsed > 0) return parsed;
  }
  return env?.PROD ? 4_500_000 : 10 * 1024 * 1024;
}

export const MAX_FILE_SIZE_BYTES = resolveMaxUploadBytes();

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
  const maxMbLabel = `${(MAX_FILE_SIZE_BYTES / (1024 * 1024)).toFixed(1).replace(/\.0$/, "")}MB`;

  if (!isPdfMimeType && !isPdfExtension) {
    throw new ApiError(
      400,
      `This file isn't a PDF. Upload a .pdf file with selectable text under ${maxMbLabel}.`,
    );
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new ApiError(
      400,
      `This PDF is larger than ${maxMbLabel}. Please upload a smaller file.`,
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

function mapStatusCode(statusCode: number): AnalysisErrorCode {
  if (statusCode === 400 || statusCode === 413 || statusCode === 422) return 400;
  if (statusCode === 429) return 429;
  if (statusCode === 503) return 503;
  return 502;
}

function throwForHttpStatus(status: number, detail: string | null, fallback400: string): never {
  if (status === 400 || status === 413 || status === 422) {
    throw new ApiError(400, detail ?? fallback400);
  }
  if (status === 429) {
    throw new ApiError(429, detail ?? "Too many requests. Please wait a moment and try again.");
  }
  if (status === 503) {
    throw new ApiError(503, detail ?? "The analysis service is busy right now. Please retry shortly.");
  }
  throw new ApiError(
    502,
    detail ?? "The analysis service returned an unexpected response. Try again in a moment.",
  );
}

export async function analyzeContract(
  file: File,
  onProgress?: (step: AnalysisProgressStep) => void,
): Promise<AnalysisResult> {
  validatePdfFile(file);

  const formData = new FormData();
  formData.append("file", file);
  const endpoint = onProgress ? "/api/v1/analyze/stream" : "/api/v1/analyze";

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      body: formData,
    });

    if (!response.ok) {
      const detail = await readErrorDetail(response);
      throwForHttpStatus(
        response.status,
        detail,
        "This PDF couldn't be read. Make sure it's a text-based PDF with selectable text.",
      );
    }

    const contentType = response.headers.get("content-type") ?? "";
    if (!onProgress || !contentType.includes("text/event-stream") || !response.body) {
      return (await response.json()) as AnalysisResult;
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let finalResult: AnalysisResult | null = null;

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      const frames = buffer.split("\n\n");
      buffer = frames.pop() ?? "";

      for (const frame of frames) {
        const dataLine = frame
          .split("\n")
          .find((line) => line.startsWith("data: "));
        if (!dataLine) continue;

        const payload = JSON.parse(dataLine.slice(6)) as
          | { event: "step"; step: string; status: AnalysisProgressStep["status"]; detail: string }
          | { event: "result"; data: AnalysisResult }
          | { event: "error"; status_code?: number; detail?: string };

        if (payload.event === "step") {
          onProgress({
            step: payload.step,
            status: payload.status,
            detail: payload.detail,
          });
        } else if (payload.event === "error") {
          throw new ApiError(
            mapStatusCode(payload.status_code ?? 502),
            payload.detail ?? "Contract analysis failed.",
          );
        } else if (payload.event === "result") {
          finalResult = payload.data;
        }
      }
    }

    if (!finalResult) {
      throw new ApiError(502, "The analysis stream ended before returning a result.");
    }
    return finalResult;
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
      const detail = await readErrorDetail(response);
      throwForHttpStatus(
        response.status,
        detail,
        "Invalid rewrite request.",
      );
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
      const detail = await readErrorDetail(response);
      if (response.status === 404) {
        throw new ApiError(400, detail ?? "Session expired. Please analyze the contract again.");
      }
      throwForHttpStatus(response.status, detail, "Invalid chat request.");
    }

    const data = await response.json() as ChatResponse;
    return data.answer;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError("network", "Couldn't reach the server. Check your connection and try again.");
  }
}
