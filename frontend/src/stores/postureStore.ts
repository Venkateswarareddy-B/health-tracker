import { create } from "zustand";
import type { PostureFrame, PostureLabel, PostureSummary } from "@/types";
import { apiClient } from "@/services/api";

interface PostureState {
  currentFrame: PostureFrame | null;
  history: PostureFrame[];          // rolling last 60 frames
  summary: PostureSummary | null;
  alertCount: number;
  lastAlertTime: number;

  updateFrame: (frame: PostureFrame) => void;
  recordPostureEvent: (frame: PostureFrame) => Promise<void>;
  fetchSummary: () => Promise<void>;
  reset: () => void;
}

const ALERT_COOLDOWN_MS = 60_000; // 1 min between repeat alerts

export const usePostureStore = create<PostureState>((set, get) => ({
  currentFrame: null,
  history: [],
  summary: null,
  alertCount: 0,
  lastAlertTime: 0,

  updateFrame: (frame) => {
    set((s) => ({
      currentFrame: frame,
      history: [...s.history.slice(-59), frame],
    }));
  },

  recordPostureEvent: async (frame) => {
    const shouldAlert =
      (frame.label === "slouching" || frame.label === "forward_lean") &&
      Date.now() - get().lastAlertTime > ALERT_COOLDOWN_MS;

    try {
      await apiClient.post("/api/posture/event", {
        posture_label: frame.label,
        confidence: frame.confidence,
        feedback: frame.feedback,
        is_alert: shouldAlert,
      });
      if (shouldAlert) {
        set((s) => ({ alertCount: s.alertCount + 1, lastAlertTime: Date.now() }));
      }
    } catch { /* silent */ }
  },

  fetchSummary: async () => {
    try {
      const { data } = await apiClient.get<PostureSummary>("/api/posture/summary");
      set({ summary: data });
    } catch { /* silent */ }
  },

  reset: () => set({ currentFrame: null, history: [], alertCount: 0 }),
}));
