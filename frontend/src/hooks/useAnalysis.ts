import { useCallback, useState } from "react";
import { analyzeContract, ApiError } from "../api/analyzeContract";
import type { AnalysisState } from "../types/contract";

const initialState: AnalysisState = {
  status: "idle",
  result: null,
  error: null,
  sourceFileName: null,
};

export function useAnalysis() {
  const [state, setState] = useState<AnalysisState>(initialState);

  const reset = useCallback(() => {
    setState(initialState);
  }, []);

  const analyzeFile = useCallback(async (file: File) => {
    setState({
      status: "uploading",
      result: null,
      error: null,
      sourceFileName: file.name,
    });

    try {
      const result = await analyzeContract(file);

      setState({
        status: "success",
        result,
        error: null,
        sourceFileName: file.name,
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
      });
    }
  }, []);

  return {
    state,
    analyzeFile,
    reset,
  };
}
