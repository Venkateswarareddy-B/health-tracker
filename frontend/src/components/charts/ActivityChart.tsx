import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend,
} from "recharts";
import type { DailyActivityPoint } from "@/types";
import { format, parseISO } from "date-fns";

interface Props { data: DailyActivityPoint[]; height?: number; }

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-card-lg px-3 py-2.5 text-xs">
      <p className="font-semibold text-slate-700 mb-1.5">{label}</p>
      {payload.map((p: any) => (
        <div key={p.name} className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full" style={{ background: p.color }} />
          <span className="text-slate-500 capitalize">{p.name}:</span>
          <span className="font-semibold text-slate-700">{p.value}m</span>
        </div>
      ))}
    </div>
  );
};

export function ActivityBarChart({ data, height = 220 }: Props) {
  const formatted = data.map(d => ({
    ...d,
    day: (() => { try { return format(parseISO(d.date), "EEE"); } catch { return d.date; } })(),
  }));

  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={formatted} barSize={9} barGap={2} margin={{ top:4, right:4, left:-20, bottom:0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
        <XAxis dataKey="day" tick={{ fontSize:11, fill:"#94a3b8" }} axisLine={false} tickLine={false} />
        <YAxis tick={{ fontSize:11, fill:"#94a3b8" }} axisLine={false} tickLine={false} />
        <Tooltip content={<CustomTooltip />} cursor={{ fill:"rgba(241,245,249,.6)" }} />
        <Legend iconType="circle" iconSize={7} wrapperStyle={{ fontSize:11, color:"#94a3b8", paddingTop:8 }} />
        <Bar dataKey="sitting_minutes"  name="sitting"  fill="#94a3b8" radius={[3,3,0,0]} />
        <Bar dataKey="standing_minutes" name="standing" fill="#14b8a6" radius={[3,3,0,0]} />
        <Bar dataKey="walking_minutes"  name="walking"  fill="#06b6d4" radius={[3,3,0,0]} />
        <Bar dataKey="exercise_minutes" name="exercise" fill="#0f766e" radius={[3,3,0,0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
