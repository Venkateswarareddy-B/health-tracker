import { useState, useCallback } from "react";
import type { PredictionRequest, PredictionResponse } from "@/types";
import { predict } from "@/services/api";

interface UsePredictState {
  data: PredictionResponse | null;
  loading: boolean;
  error: string | null;
}

export function usePredict() {
  const [state, setState] = useState<UsePredictState>({
    data: null,
    loading: false,
    error: null,
  });

  const run = useCallback(async (request: PredictionRequest) => {
    setState({ data: null, loading: true, error: null });
    try {
      const result = await predict(request);
      setState({ data: result, loading: false, error: null });
      return result;
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Prediction failed.";
      setState({ data: null, loading: false, error: message });
      return null;
    }
  }, []);

  const reset = useCallback(() => {
    setState({ data: null, loading: false, error: null });
  }, []);

  return { ...state, run, reset };
}
