import { motion } from "framer-motion";
import { cn } from "@/utils/cn";

interface StatCardProps {
  label: string;
  value: string | number;
  sub?: string;
  icon: React.ElementType;
  iconBg?: string;
  delay?: number;
  accent?: boolean;
}

export function StatCard({ label, value, sub, icon: Icon, iconBg = "bg-teal-50", delay = 0, accent = false }: StatCardProps) {
  return (
    <motion.div initial={{ opacity:0,y:14 }} animate={{ opacity:1,y:0 }} transition={{ duration:.3, delay }}
      className={cn("card p-5", accent && "card-gradient")}>
      <div className="flex items-start justify-between mb-3">
        <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">{label}</span>
        <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center", iconBg)}>
          <Icon className="w-4 h-4 text-teal-600" />
        </div>
      </div>
      <p className="text-2xl font-bold text-slate-900 leading-none">{value}</p>
      {sub && <p className="text-xs text-slate-400 mt-1.5">{sub}</p>}
    </motion.div>
  );
}
