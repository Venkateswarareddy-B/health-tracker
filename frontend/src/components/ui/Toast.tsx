import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, XCircle, AlertCircle, Info, X } from "lucide-react";
import type { Toast } from "@/types";
import { cn } from "@/utils/cn";

const ICONS = { success: CheckCircle2, error: XCircle, warning: AlertCircle, info: Info };
const STYLES = {
  success: "bg-teal-50 border-teal-200 text-teal-800",
  error:   "bg-red-50 border-red-200 text-red-800",
  warning: "bg-amber-50 border-amber-200 text-amber-800",
  info:    "bg-blue-50 border-blue-200 text-blue-800",
};
const ICON_STYLES = { success:"text-teal-500", error:"text-red-500", warning:"text-amber-500", info:"text-blue-500" };

function ToastItem({ toast, onRemove }: { toast: Toast; onRemove: (id: string) => void }) {
  const Icon = ICONS[toast.type];
  return (
    <motion.div initial={{ opacity:0,y:24,scale:.95 }} animate={{ opacity:1,y:0,scale:1 }} exit={{ opacity:0,y:-8,scale:.95 }} transition={{ duration:.18 }}
      className={cn("flex items-start gap-3 px-4 py-3 rounded-xl border shadow-card-lg text-sm font-medium min-w-[280px] max-w-sm", STYLES[toast.type])}>
      <Icon className={cn("w-4 h-4 mt-0.5 flex-shrink-0", ICON_STYLES[toast.type])} />
      <span className="flex-1">{toast.message}</span>
      <button onClick={() => onRemove(toast.id)} className="flex-shrink-0 opacity-50 hover:opacity-80 transition-opacity"><X className="w-3.5 h-3.5" /></button>
    </motion.div>
  );
}

export function ToastContainer({ toasts, onRemove }: { toasts: Toast[]; onRemove: (id: string) => void }) {
  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2">
      <AnimatePresence>{toasts.map(t => <ToastItem key={t.id} toast={t} onRemove={onRemove} />)}</AnimatePresence>
    </div>
  );
}
