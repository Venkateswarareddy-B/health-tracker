import { format, parseISO } from "date-fns";

export function formatDate(iso: string): string {
  try {
    return format(parseISO(iso), "MMM d, yyyy");
  } catch {
    return iso;
  }
}

export function formatDateTime(iso: string): string {
  try {
    return format(parseISO(iso), "MMM d, yyyy 'at' h:mm a");
  } catch {
    return iso;
  }
}

export function formatConfidence(confidence: number): string {
  return `${Math.round(confidence * 100)}%`;
}

export function formatSymptomLabel(value: string): string {
  return value
    .replace(/_/g, " ")
    .split(" ")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

export function confidenceColor(confidence: number): string {
  if (confidence >= 0.65) return "text-teal-700";
  if (confidence >= 0.4) return "text-amber-600";
  return "text-navy-500";
}

export function confidenceBg(confidence: number): string {
  if (confidence >= 0.65) return "bg-teal-600";
  if (confidence >= 0.4) return "bg-amber-500";
  return "bg-navy-400";
}
