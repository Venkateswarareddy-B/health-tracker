import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from "recharts";
import type { PostureSummary } from "@/types";

interface Props { summary: PostureSummary; }

const COLORS = ["#0f766e","#94a3b8","#f59e0b","#06b6d4"];

export function PosturePieChart({ summary }: Props) {
  const data = [
    { name: "Upright",      value: summary.upright_seconds },
    { name: "Slouching",    value: summary.slouch_seconds },
    { name: "Forward Lean", value: summary.forward_lean_seconds },
    { name: "Other",        value: Math.max(0, 100 - summary.upright_seconds - summary.slouch_seconds - summary.forward_lean_seconds) },
  ].filter(d => d.value > 0);

  if (data.length === 0) {
    return <div className="flex items-center justify-center h-32 text-sm text-slate-400">No posture data yet</div>;
  }

  return (
    <ResponsiveContainer width="100%" height={180}>
      <PieChart>
        <Pie data={data} cx="50%" cy="50%" innerRadius={45} outerRadius={70} paddingAngle={3} dataKey="value">
          {data.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
        </Pie>
        <Tooltip formatter={(v: number) => [`${v}s`, ""]} contentStyle={{ borderRadius:12, border:"1px solid #e2e8f0", fontSize:11 }} />
        <Legend iconType="circle" iconSize={7} wrapperStyle={{ fontSize:11, color:"#94a3b8" }} />
      </PieChart>
    </ResponsiveContainer>
  );
}
