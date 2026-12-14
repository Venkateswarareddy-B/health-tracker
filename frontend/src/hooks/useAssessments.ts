import { useState, useCallback } from "react";
import type { Assessment } from "@/types";
import {
  getAssessments,
  saveAssessment,
  deleteAssessment,
  clearAllAssessments,
} from "@/utils/storage";

export function useAssessments() {
  const [assessments, setAssessments] = useState<Assessment[]>(() =>
    getAssessments()
  );

  const refresh = useCallback(() => {
    setAssessments(getAssessments());
  }, []);

  const save = useCallback((assessment: Assessment) => {
    saveAssessment(assessment);
    setAssessments(getAssessments());
  }, []);

  const remove = useCallback((id: string) => {
    deleteAssessment(id);
    setAssessments(getAssessments());
  }, []);

  const clearAll = useCallback(() => {
    clearAllAssessments();
    setAssessments([]);
  }, []);

  return { assessments, save, remove, clearAll, refresh };
}
