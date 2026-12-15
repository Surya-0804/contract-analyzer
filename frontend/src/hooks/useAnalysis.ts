import { useCallback, useState } from "react";
import { analyzeContract, ApiError } from "../api/analyzeContract";
import sampleAnalysis from "../mocks/sampleAnalysis.json";
import type { AnalysisProgressStep, AnalysisResult, AnalysisState } from "../types/contract";

const initialState: AnalysisState = {
  status: "idle",
  result: null,
  error: null,
  sourceFileName: null,
  progress: [],
};

function mergeProgressStep(
  current: AnalysisProgressStep[],
  incoming: AnalysisProgressStep,
): AnalysisProgressStep[] {
  const index = current.findIndex((item) => item.step === incoming.step);
  if (index === -1) {
    return [...current, incoming];
  }
  const updated = [...current];
  updated[index] = incoming;
  return updated;
}

export function useAnalysis() {
  const [state, setState] = useState<AnalysisState>(initialState);

  const reset = useCallback(() => {
    setState(initialState);
  }, []);

  const loadSample = useCallback(() => {
    setState({
      status: "success",
      result: sampleAnalysis as AnalysisResult,
      error: null,
      sourceFileName: "Sample — Consulting Agreement.pdf",
      progress: [],
    });
  }, []);

  const analyzeFile = useCallback(async (file: File) => {
    setState({
      status: "uploading",
      result: null,
      error: null,
      sourceFileName: file.name,
      progress: [{ step: "ingest", status: "started", detail: "Uploading and reading PDF" }],
    });

    try {
      const result = await analyzeContract(file, (step) => {
        setState((prev) => ({
          ...prev,
          progress: mergeProgressStep(prev.progress, step),
        }));
      });

      setState({
        status: "success",
        result,
        error: null,
        sourceFileName: file.name,
        progress: [],
      });
    } catch (error) {
      if (error instanceof ApiError) {
        setState({
          status: "error",
          result: null,
          error: {
            code: error.code,
            message: error.message,
          },
          sourceFileName: file.name,
          progress: [],
        });
        return;
      }

      setState({
        status: "error",
        result: null,
        error: {
          code: "network",
          message:
            "Couldn't reach the server. Check your connection and try again.",
        },
        sourceFileName: file.name,
        progress: [],
      });
    }
  }, []);

  return {
    state,
    analyzeFile,
    loadSample,
    reset,
  };
}
