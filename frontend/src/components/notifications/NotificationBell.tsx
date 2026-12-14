import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Bell, X, Check, AlertTriangle, Info, Calendar, Activity } from "lucide-react";
import { useNotificationStore } from "@/stores/notificationStore";
import { formatDateTime } from "@/utils/format";
import { cn } from "@/utils/cn";
import type { AppNotification } from "@/types";

const TYPE_ICONS = {
  posture_alert:      AlertTriangle,
  activity_reminder:  Activity,
  wellness_plan:      Calendar,
  info:               Info,
};
const TYPE_STYLES = {
  posture_alert:     "text-amber-500 bg-amber-50",
  activity_reminder: "text-teal-600 bg-teal-50",
  wellness_plan:     "text-cyan-600 bg-cyan-50",
  info:              "text-slate-500 bg-slate-100",
};

function NotifItem({ n }: { n: AppNotification }) {
  const { markRead, dismiss } = useNotificationStore();
  const Icon = TYPE_ICONS[n.type] ?? Info;
  return (
    <div className={cn("flex gap-3 px-4 py-3 hover:bg-slate-50 transition-colors", !n.read && "bg-teal-50/40")}>
      <div className={cn("flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center mt-0.5", TYPE_STYLES[n.type] ?? TYPE_STYLES.info)}>
        <Icon className="w-4 h-4" />
      </div>
      <div className="flex-1 min-w-0">
        <p className={cn("text-xs font-semibold text-slate-800 leading-snug", !n.read && "text-slate-900")}>{n.title}</p>
        <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">{n.message}</p>
        <p className="text-[10px] text-slate-400 mt-1">{formatDateTime(n.created_at)}</p>
      </div>
      <div className="flex-shrink-0 flex flex-col gap-1 ml-1">
        {!n.read && (
          <button onClick={() => markRead(n.id)} className="p-1 rounded hover:bg-teal-100 text-teal-600 transition-colors" title="Mark read">
            <Check className="w-3 h-3" />
          </button>
        )}
        <button onClick={() => dismiss(n.id)} className="p-1 rounded hover:bg-red-50 text-slate-400 hover:text-red-500 transition-colors" title="Dismiss">
          <X className="w-3 h-3" />
        </button>
      </div>
    </div>
  );
}

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const { notifications, unreadCount, fetchNotifications } = useNotificationStore();

  useEffect(() => { fetchNotifications(); }, [fetchNotifications]);
  useEffect(() => {
    const timer = setInterval(() => fetchNotifications(), 30_000);
    return () => clearInterval(timer);
  }, [fetchNotifications]);
  useEffect(() => {
    function handler(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen(o => !o)}
        className={cn("btn-icon relative", open && "bg-slate-100 text-slate-700")}
        aria-label="Notifications">
        <Bell className="w-[18px] h-[18px]" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-red-500 text-white text-[9px] font-bold flex items-center justify-center">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity:0, scale:.95, y:-8 }} animate={{ opacity:1, scale:1, y:0 }} exit={{ opacity:0, scale:.95, y:-8 }}
            transition={{ duration:.15 }}
            className="absolute right-0 top-full mt-2 w-80 bg-white rounded-2xl border border-slate-200 shadow-card-lg z-50 overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
              <span className="text-sm font-bold text-slate-800">Notifications</span>
              {unreadCount > 0 && <span className="badge-teal">{unreadCount} new</span>}
            </div>
            <div className="max-h-80 overflow-y-auto scrollbar-hide divide-y divide-slate-100">
              {notifications.length === 0
                ? <p className="text-xs text-slate-400 text-center py-8">No notifications</p>
                : notifications.map(n => <NotifItem key={n.id} n={n} />)}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
