import type { AnalysisResult, AnalysisError } from "../types/contract";

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;
const MOCK_ANALYSIS_URL = new URL(
  "../mocks/sampleAnalysis.json",
  import.meta.url,
);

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
      if (response.status === 400) {
        throw new ApiError(400, "This PDF couldn't be read. Make sure it's a text-based PDF, under 10MB, with selectable text.");
      }
      if (response.status === 503 || response.status === 429) {
        throw new ApiError(503, "The analysis service is busy right now. Please retry shortly.");
      }
      throw new ApiError(502, "The analysis service returned an unexpected response. Try again in a moment.");
    }

    return (await response.json()) as AnalysisResult;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    throw new ApiError("network", "Couldn't reach the server. Check your connection and try again.");
  }
}
