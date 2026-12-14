import type { Assessment } from "@/types";

const STORAGE_KEY = "healthtrack_assessments";

export function getAssessments(): Assessment[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Assessment[]) : [];
  } catch {
    return [];
  }
}

export function saveAssessment(assessment: Assessment): void {
  const existing = getAssessments();
  // Newest first
  const updated = [assessment, ...existing];
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
}

export function deleteAssessment(id: string): void {
  const existing = getAssessments();
  const updated = existing.filter((a) => a.id !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
}

export function clearAllAssessments(): void {
  localStorage.removeItem(STORAGE_KEY);
}

export function getAssessmentById(id: string): Assessment | undefined {
  return getAssessments().find((a) => a.id === id);
}
