import { motion } from "framer-motion";
import type { LucideIcon } from "lucide-react";
interface Props { icon: LucideIcon; title: string; description: string; action?: React.ReactNode; }
export function EmptyState({ icon: Icon, title, description, action }: Props) {
  return (
    <motion.div initial={{ opacity:0,y:12 }} animate={{ opacity:1,y:0 }} transition={{ duration:.3 }}
      className="flex flex-col items-center justify-center py-20 text-center px-6">
      <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center mb-5">
        <Icon className="w-8 h-8 text-slate-400" />
      </div>
      <h3 className="text-base font-semibold text-slate-700 mb-2">{title}</h3>
      <p className="text-sm text-slate-400 max-w-xs leading-relaxed mb-6">{description}</p>
      {action}
    </motion.div>
  );
}
