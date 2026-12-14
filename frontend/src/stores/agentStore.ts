import { create } from "zustand";
import type { ChatMessage, WellnessPlan, AgentStatusResponse } from "@/types";
import { apiClient } from "@/services/api";

let msgCounter = 0;
function makeId() { return `msg-${++msgCounter}-${Date.now()}`; }

interface AgentState {
  messages: ChatMessage[];
  conversationId: string | null;
  loading: boolean;
  error: string | null;
  currentPlan: WellnessPlan | null;
  agentStatus: AgentStatusResponse | null;
  planLoading: boolean;

  sendMessage: (text: string) => Promise<void>;
  generatePlan: (focusArea?: string, goals?: string[]) => Promise<void>;
  fetchStatus: () => Promise<void>;
  clearConversation: () => void;
}

export const useAgentStore = create<AgentState>((set, get) => ({
  messages: [],
  conversationId: null,
  loading: false,
  error: null,
  currentPlan: null,
  agentStatus: null,
  planLoading: false,

  sendMessage: async (text: string) => {
    const userMsg: ChatMessage = {
      id: makeId(), role: "user", content: text,
      timestamp: new Date().toISOString(),
    };
    set((s) => ({ messages: [...s.messages, userMsg], loading: true, error: null }));

    try {
      const { data } = await apiClient.post("/api/agent/chat", {
        message: text,
        conversation_id: get().conversationId,
      });
      const assistantMsg: ChatMessage = {
        id: makeId(), role: "assistant", content: data.response,
        timestamp: new Date().toISOString(),
        agent_used: data.agent_used,
        is_fallback: data.is_fallback,
        tool_calls: data.tool_calls,
      };
      set((s) => ({
        messages: [...s.messages, assistantMsg],
        conversationId: data.conversation_id,
        loading: false,
      }));
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : "Failed to reach AI assistant.";
      set((s) => ({
        messages: [...s.messages, {
          id: makeId(), role: "assistant",
          content: "I'm having trouble connecting right now. Please check that the backend is running.",
          timestamp: new Date().toISOString(), is_fallback: true,
        }],
        loading: false, error: errMsg,
      }));
    }
  },

  generatePlan: async (focusArea = "general", goals = []) => {
    set({ planLoading: true, error: null });
    try {
      const { data } = await apiClient.post<WellnessPlan>("/api/agent/wellness-plan", {
        focus_area: focusArea, goals,
      });
      set({ currentPlan: data, planLoading: false });
    } catch {
      set({ planLoading: false, error: "Failed to generate wellness plan." });
    }
  },

  fetchStatus: async () => {
    try {
      const { data } = await apiClient.get<AgentStatusResponse>("/api/agent/status");
      set({ agentStatus: data });
    } catch { /* silent */ }
  },

  clearConversation: () => set({ messages: [], conversationId: null, error: null }),
}));
