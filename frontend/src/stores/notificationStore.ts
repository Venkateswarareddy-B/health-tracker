import { create } from "zustand";
import type { AppNotification } from "@/types";
import { apiClient } from "@/services/api";

interface NotificationState {
  notifications: AppNotification[];
  unreadCount: number;
  loading: boolean;

  fetchNotifications: () => Promise<void>;
  markRead: (id: string) => Promise<void>;
  dismiss: (id: string) => Promise<void>;
  addLocal: (n: Omit<AppNotification, "id" | "created_at" | "read" | "dismissed">) => void;
}

let localId = 0;

export const useNotificationStore = create<NotificationState>((set, get) => ({
  notifications: [],
  unreadCount: 0,
  loading: false,

  fetchNotifications: async () => {
    set({ loading: true });
    try {
      const { data } = await apiClient.get<AppNotification[]>("/api/agent/notifications");
      const unread = data.filter((n) => !n.read && !n.dismissed).length;
      set({ notifications: data, unreadCount: unread, loading: false });
    } catch { set({ loading: false }); }
  },

  markRead: async (id) => {
    try {
      await apiClient.post(`/api/agent/notifications/${id}/read`);
      set((s) => ({
        notifications: s.notifications.map((n) =>
          n.id === id ? { ...n, read: true } : n
        ),
        unreadCount: Math.max(0, s.unreadCount - 1),
      }));
    } catch { /* silent */ }
  },

  dismiss: async (id) => {
    try {
      await apiClient.post(`/api/agent/notifications/${id}/dismiss`);
      set((s) => ({
        notifications: s.notifications.filter((n) => n.id !== id),
        unreadCount: s.notifications.find((n) => n.id === id && !n.read)
          ? Math.max(0, s.unreadCount - 1)
          : s.unreadCount,
      }));
    } catch { /* silent */ }
  },

  addLocal: (n) => {
    const notif: AppNotification = {
      ...n, id: `local-${++localId}`,
      created_at: new Date().toISOString(), read: false, dismissed: false,
    };
    set((s) => ({
      notifications: [notif, ...s.notifications],
      unreadCount: s.unreadCount + 1,
    }));
  },
}));
