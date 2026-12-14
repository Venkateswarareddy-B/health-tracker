// ============================================================
// HealthTrack AI v2 – Shared TypeScript Types
// ============================================================

// ---------------------------------------------------------------------------
// API – Prediction (preserved from v1)
// ---------------------------------------------------------------------------
export interface PredictionRequest {
  symptoms: string[];
  age_group?: string;
  duration?: string;
  severity?: string;
}
export interface PredictionResult {
  condition: string;
  confidence: number;
  description: string;
  associated_symptoms: string[];
}
export interface PredictionResponse {
  success: boolean;
  predictions: PredictionResult[];
  symptoms_analyzed: string[];
  unknown_symptoms: string[];
  assessment_id: string;
  timestamp: string;
  disclaimer: string;
}
export interface SymptomsResponse { symptoms: string[]; total: number; }
export interface ModelInfoResponse {
  model_type: string; dataset_description: string; num_features: number;
  num_conditions: number; conditions: string[]; accuracy: number;
  hamming_loss: number; training_note: string;
}
export interface HealthResponse { status: string; model_loaded: boolean; version: string; }

// ---------------------------------------------------------------------------
// Local storage – Assessment
// ---------------------------------------------------------------------------
export interface Assessment {
  id: string; date: string; symptoms: string[];
  age_group?: string; duration?: string; severity?: string;
  predictions: PredictionResult[]; disclaimer: string;
}

// ---------------------------------------------------------------------------
// Activity
// ---------------------------------------------------------------------------
export type SessionType = "sitting" | "standing" | "walking" | "exercise";

export interface ActivitySessionCreate {
  session_type: SessionType;
  duration_seconds: number;
  posture_label?: string;
  notes?: string;
}
export interface ActivitySessionOut extends ActivitySessionCreate {
  id: string; created_at: string;
}
export interface ActivitySummary {
  date: string; total_seconds: number;
  sitting_seconds: number; standing_seconds: number;
  walking_seconds: number; exercise_seconds: number;
  monitoring_sessions: number; posture_alerts: number;
}
export interface DailyActivityPoint {
  date: string; sitting_minutes: number; standing_minutes: number;
  walking_minutes: number; exercise_minutes: number;
}
export interface WeeklyAnalytics {
  week_start: string; week_end: string;
  daily_points: DailyActivityPoint[];
  total_sitting_minutes: number; total_active_minutes: number;
  posture_improvement_score: number; assessment_count: number;
}

// ---------------------------------------------------------------------------
// Posture
// ---------------------------------------------------------------------------
export type PostureLabel = "upright" | "sitting" | "standing" | "slouching" | "forward_lean" | "unknown";

export interface PostureEventCreate {
  posture_label: PostureLabel;
  confidence: number;
  feedback?: string;
  is_alert?: boolean;
}
export interface PostureSummary {
  date: string; dominant_posture: PostureLabel;
  upright_seconds: number; slouch_seconds: number;
  forward_lean_seconds: number; total_alerts: number;
  average_confidence: number;
}
export interface PostureFrame {
  label: PostureLabel;
  confidence: number;
  feedback: string;
  landmarks?: PoseLandmark[];
  timestamp: number;
}
export interface PoseLandmark { x: number; y: number; z: number; visibility?: number; }

// ---------------------------------------------------------------------------
// Agent / AI Assistant
// ---------------------------------------------------------------------------
export interface AgentChatRequest {
  message: string;
  conversation_id?: string;
  context?: Record<string, unknown>;
}
export interface AgentChatResponse {
  success: boolean;
  conversation_id: string;
  response: string;
  agent_used: string;
  tool_calls: string[];
  is_fallback: boolean;
  disclaimer: string;
}
export interface WellnessPlanItem {
  time: string; activity: string;
  duration_minutes: number; category: string; rationale: string;
}
export interface WellnessPlanRequest {
  goals?: string[];
  preferences?: Record<string, unknown>;
  focus_area?: string;
}

export interface WellnessPlan {
  plan_id: string; generated_at: string; focus_area: string;
  items: WellnessPlanItem[]; summary: string;
  is_fallback: boolean; disclaimer: string;
}
export interface AgentStatusResponse {
  llm_available: boolean; llm_provider: string;
  agents_registered: string[]; tools_registered: string[];
  fallback_active: boolean;
}
export interface ChatMessage {
  id: string; role: "user" | "assistant" | "system";
  content: string; timestamp: string;
  agent_used?: string; is_fallback?: boolean; tool_calls?: string[];
}

// ---------------------------------------------------------------------------
// Notifications
// ---------------------------------------------------------------------------
export type NotificationType = "posture_alert" | "activity_reminder" | "wellness_plan" | "info";

export interface AppNotification {
  id: string; type: NotificationType;
  title: string; message: string;
  created_at: string; read: boolean; dismissed: boolean;
}

// ---------------------------------------------------------------------------
// UI helpers (preserved)
// ---------------------------------------------------------------------------
export type Severity = "Mild" | "Moderate" | "Severe";
export type AgeGroup = "Child (0-12)" | "Teen (13-17)" | "Adult (18-60)" | "Senior (60+)";
export interface SymptomOption { value: string; label: string; }
export type ToastType = "success" | "error" | "info" | "warning";
export interface Toast { id: string; type: ToastType; message: string; }
