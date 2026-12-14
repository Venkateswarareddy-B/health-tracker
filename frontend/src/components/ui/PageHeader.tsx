import { motion } from "framer-motion";
interface Props { title: string; subtitle?: string; action?: React.ReactNode; badge?: React.ReactNode; }
export function PageHeader({ title, subtitle, action, badge }: Props) {
  return (
    <motion.div initial={{ opacity:0,y:-8 }} animate={{ opacity:1,y:0 }} transition={{ duration:.3 }}
      className="flex items-start justify-between gap-4 mb-7">
      <div>
        <div className="flex items-center gap-2.5 mb-1">{badge}<h1 className="text-xl font-bold text-slate-900">{title}</h1></div>
        {subtitle && <p className="text-sm text-slate-500">{subtitle}</p>}
      </div>
      {action && <div className="flex-shrink-0">{action}</div>}
    </motion.div>
  );
}
