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

async function loadMockAnalysis(): Promise<AnalysisResult> {
  const response = await fetch(MOCK_ANALYSIS_URL);

  if (!response.ok) {
    throw new ApiError(
      502,
      "The analysis service returned an unexpected response.",
    );
  }

  return (await response.json()) as AnalysisResult;
}

function delay(milliseconds: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, milliseconds);
  });
}

export async function analyzeContract(file: File): Promise<AnalysisResult> {
  validatePdfFile(file);
  await delay(900);
  return loadMockAnalysis();
}
