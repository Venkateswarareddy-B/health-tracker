import { create } from "zustand";
import type { ActivitySummary, DailyActivityPoint, SessionType } from "@/types";
import { apiClient } from "@/services/api";

interface ActivityState {
  todaySummary: ActivitySummary | null;
  weeklyPoints: DailyActivityPoint[];
  isMonitoring: boolean;
  monitoringStartTime: number | null;
  currentSessionType: SessionType;
  loading: boolean;

  setMonitoring: (active: boolean) => void;
  setSessionType: (t: SessionType) => void;
  fetchTodaySummary: () => Promise<void>;
  fetchWeeklyPoints: () => Promise<void>;
  recordSession: (type: SessionType, durationSeconds: number, postureLabel?: string) => Promise<void>;
}

export const useActivityStore = create<ActivityState>((set, get) => ({
  todaySummary: null,
  weeklyPoints: [],
  isMonitoring: false,
  monitoringStartTime: null,
  currentSessionType: "sitting",
  loading: false,

  setMonitoring: (active) =>
    set({
      isMonitoring: active,
      monitoringStartTime: active ? Date.now() : null,
    }),

  setSessionType: (t) => set({ currentSessionType: t }),

  fetchTodaySummary: async () => {
    try {
      const { data } = await apiClient.get<ActivitySummary>("/api/activity/summary");
      set({ todaySummary: data });
    } catch { /* silent – component shows cached state */ }
  },

  fetchWeeklyPoints: async () => {
    try {
      const { data } = await apiClient.get<DailyActivityPoint[]>("/api/activity/history");
      set({ weeklyPoints: data });
    } catch { /* silent */ }
  },

  recordSession: async (type, durationSeconds, postureLabel) => {
    try {
      await apiClient.post("/api/activity/session", {
        session_type: type,
        duration_seconds: durationSeconds,
        posture_label: postureLabel,
      });
      get().fetchTodaySummary();
    } catch { /* silent */ }
  },
}));
