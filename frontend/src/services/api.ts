import axios, { AxiosError } from "axios";
import type {
  PredictionRequest, PredictionResponse, SymptomsResponse,
  ModelInfoResponse, HealthResponse,
  ActivitySessionCreate, ActivitySessionOut, ActivitySummary, DailyActivityPoint,
  WeeklyAnalytics, PostureEventCreate, PostureSummary,
  AgentChatRequest, AgentChatResponse, WellnessPlan, WellnessPlanRequest,
  AgentStatusResponse, AppNotification,
} from "@/types";

// ---------------------------------------------------------------------------
// Axios instance
// ---------------------------------------------------------------------------
const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8000";

export const apiClient = axios.create({
  baseURL: BASE_URL,
  timeout: 30_000,
  headers: { "Content-Type": "application/json" },
});

// ---------------------------------------------------------------------------
// Error helper
// ---------------------------------------------------------------------------
function extractMessage(err: unknown): string {
  if (err instanceof AxiosError) {
    const data = err.response?.data;
    if (data?.detail) return String(data.detail);
    if (data?.error) return String(data.error);
    if (err.message) return err.message;
  }
  if (err instanceof Error) return err.message;
  return "An unexpected error occurred.";
}

// ---------------------------------------------------------------------------
// Health (preserved)
// ---------------------------------------------------------------------------
export async function checkHealth(): Promise<HealthResponse> {
  try { const { data } = await apiClient.get<HealthResponse>("/api/health"); return data; }
  catch (err) { throw new Error(extractMessage(err)); }
}

// ---------------------------------------------------------------------------
// Symptoms / Prediction (preserved)
// ---------------------------------------------------------------------------
export async function fetchSymptoms(): Promise<SymptomsResponse> {
  try { const { data } = await apiClient.get<SymptomsResponse>("/api/symptoms"); return data; }
  catch (err) { throw new Error(extractMessage(err)); }
}

export async function predict(request: PredictionRequest): Promise<PredictionResponse> {
  try { const { data } = await apiClient.post<PredictionResponse>("/api/predict", request); return data; }
  catch (err) { throw new Error(extractMessage(err)); }
}

export async function fetchModelInfo(): Promise<ModelInfoResponse> {
  try { const { data } = await apiClient.get<ModelInfoResponse>("/api/model-info"); return data; }
  catch (err) { throw new Error(extractMessage(err)); }
}

// ---------------------------------------------------------------------------
// Activity
// ---------------------------------------------------------------------------
export async function createActivitySession(req: ActivitySessionCreate): Promise<ActivitySessionOut> {
  try { const { data } = await apiClient.post<ActivitySessionOut>("/api/activity/session", req); return data; }
  catch (err) { throw new Error(extractMessage(err)); }
}

export async function fetchActivitySummary(date?: string): Promise<ActivitySummary> {
  try {
    const params = date ? { target_date: date } : {};
    const { data } = await apiClient.get<ActivitySummary>("/api/activity/summary", { params });
    return data;
  } catch (err) { throw new Error(extractMessage(err)); }
}

export async function fetchActivityHistory(): Promise<DailyActivityPoint[]> {
  try { const { data } = await apiClient.get<DailyActivityPoint[]>("/api/activity/history"); return data; }
  catch (err) { throw new Error(extractMessage(err)); }
}

// ---------------------------------------------------------------------------
// Posture
// ---------------------------------------------------------------------------
export async function createPostureEvent(req: PostureEventCreate): Promise<{ success: boolean; id: string }> {
  try { const { data } = await apiClient.post("/api/posture/event", req); return data; }
  catch (err) { throw new Error(extractMessage(err)); }
}

export async function fetchPostureSummary(): Promise<PostureSummary> {
  try { const { data } = await apiClient.get<PostureSummary>("/api/posture/summary"); return data; }
  catch (err) { throw new Error(extractMessage(err)); }
}

// ---------------------------------------------------------------------------
// Analytics
// ---------------------------------------------------------------------------
export async function fetchWeeklyAnalytics(): Promise<WeeklyAnalytics> {
  try { const { data } = await apiClient.get<WeeklyAnalytics>("/api/analytics/weekly"); return data; }
  catch (err) { throw new Error(extractMessage(err)); }
}

// ---------------------------------------------------------------------------
// Agent
// ---------------------------------------------------------------------------
export async function agentChat(req: AgentChatRequest): Promise<AgentChatResponse> {
  try { const { data } = await apiClient.post<AgentChatResponse>("/api/agent/chat", req); return data; }
  catch (err) { throw new Error(extractMessage(err)); }
}

export async function generateWellnessPlan(req: WellnessPlanRequest): Promise<WellnessPlan> {
  try { const { data } = await apiClient.post<WellnessPlan>("/api/agent/wellness-plan", req); return data; }
  catch (err) { throw new Error(extractMessage(err)); }
}

export async function fetchAgentStatus(): Promise<AgentStatusResponse> {
  try { const { data } = await apiClient.get<AgentStatusResponse>("/api/agent/status"); return data; }
  catch (err) { throw new Error(extractMessage(err)); }
}

// ---------------------------------------------------------------------------
// Notifications
// ---------------------------------------------------------------------------
export async function fetchNotifications(): Promise<AppNotification[]> {
  try { const { data } = await apiClient.get<AppNotification[]>("/api/agent/notifications"); return data; }
  catch (err) { throw new Error(extractMessage(err)); }
}

export async function markNotificationRead(id: string): Promise<void> {
  try { await apiClient.post(`/api/agent/notifications/${id}/read`); }
  catch (err) { throw new Error(extractMessage(err)); }
}

export async function dismissNotification(id: string): Promise<void> {
  try { await apiClient.post(`/api/agent/notifications/${id}/dismiss`); }
  catch (err) { throw new Error(extractMessage(err)); }
}
