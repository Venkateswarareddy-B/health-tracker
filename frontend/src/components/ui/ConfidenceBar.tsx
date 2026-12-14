import { motion } from "framer-motion";
import { formatConfidence, confidenceBg } from "@/utils/format";
interface Props { confidence: number; delay?: number; }
export function ConfidenceBar({ confidence, delay = 0 }: Props) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <span className="text-xs text-slate-500 font-medium">Model confidence</span>
        <span className="text-xs font-semibold text-slate-700">{formatConfidence(confidence)}</span>
      </div>
      <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
        <motion.div initial={{ width:0 }} animate={{ width:`${confidence*100}%` }} transition={{ duration:.8, delay, ease:"easeOut" }}
          className={`h-full rounded-full ${confidenceBg(confidence)}`} />
      </div>
    </div>
  );
}
