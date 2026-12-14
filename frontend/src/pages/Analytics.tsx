import { useEffect } from "react";
import { motion } from "framer-motion";
import {
  BarChart2, TrendingUp, Clock, Dumbbell, Award,
  RefreshCw, AlertTriangle,
} from "lucide-react";
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer,
} from "recharts";
import { format, parseISO } from "date-fns";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { Skeleton } from "@/components/ui/Skeleton";
import { Disclaimer } from "@/components/ui/Disclaimer";
import { useActivityStore } from "@/stores/activityStore";
import { usePostureStore } from "@/stores/postureStore";

const COLORS = ["#0f766e", "#14b8a6", "#06b6d4", "#94a3b8"];

// ---- Custom tooltip ----
function ChartTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-card-lg px-3 py-2.5 text-xs min-w-[120px]">
      <p className="font-semibold text-slate-700 mb-1.5">{label}</p>
      {payload.map((p: any) => (
        <div key={p.name} className="flex items-center gap-2 mb-0.5">
          <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: p.color }} />
          <span className="text-slate-500 capitalize">{p.name.replace("_minutes","").replace("_"," ")}:</span>
          <span className="font-semibold text-slate-800 ml-auto">{typeof p.value === "number" ? `${p.value}m` : p.value}</span>
        </div>
      ))}
    </div>
  );
}

// ---- Format date label ----
function fmtDay(iso: string) {
  try { return format(parseISO(iso), "EEE"); } catch { return iso; }
}

export function Analytics() {
  const { weeklyPoints, todaySummary, fetchWeeklyPoints, fetchTodaySummary } = useActivityStore();
  const { summary: postureSummary, fetchSummary: fetchPosture } = usePostureStore();

  useEffect(() => {
    fetchWeeklyPoints();
    fetchTodaySummary();
    fetchPosture();
  }, [fetchWeeklyPoints, fetchTodaySummary, fetchPosture]);

  // Totals
  const totalActive   = weeklyPoints.reduce((s, d) => s + d.standing_minutes + d.walking_minutes + d.exercise_minutes, 0);
  const totalSitting  = weeklyPoints.reduce((s, d) => s + d.sitting_minutes, 0);
  const totalExercise = weeklyPoints.reduce((s, d) => s + d.exercise_minutes, 0);
  const activeDays    = weeklyPoints.filter(d => d.standing_minutes + d.walking_minutes + d.exercise_minutes > 5).length;

  // Chart data
  const chartData = weeklyPoints.map(d => ({ ...d, day: fmtDay(d.date) }));

  // Posture pie
  const posturePieData = postureSummary ? [
    { name: "Upright",       value: postureSummary.upright_seconds },
    { name: "Slouching",     value: postureSummary.slouch_seconds },
    { name: "Forward Lean",  value: postureSummary.forward_lean_seconds },
  ].filter(d => d.value > 0) : [];

  // Sitting vs active area
  const areaData = chartData.map(d => ({
    day: d.day,
    "Active": Math.round(d.standing_minutes + d.walking_minutes + d.exercise_minutes),
    "Sitting": Math.round(d.sitting_minutes),
  }));

  const hasData = weeklyPoints.some(d => d.sitting_minutes + d.standing_minutes + d.walking_minutes + d.exercise_minutes > 0);

  return (
    <div className="page-container">
      <PageHeader
        title="Health Analytics"
        subtitle="Weekly activity trends, posture breakdown, and fitness insights."
        action={
          <button onClick={() => { fetchWeeklyPoints(); fetchTodaySummary(); fetchPosture(); }}
            className="btn-ghost text-xs gap-1.5">
            <RefreshCw className="w-3.5 h-3.5" />Refresh
          </button>
        }
      />

      {/* Summary stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        <StatCard label="Active Minutes" value={`${Math.round(totalActive)}m`}  sub="this week"      icon={TrendingUp} delay={0.05} />
        <StatCard label="Sitting Minutes" value={`${Math.round(totalSitting)}m`} sub="this week"     icon={Clock}      delay={0.1} />
        <StatCard label="Exercise"        value={`${Math.round(totalExercise)}m`} sub="this week"    icon={Dumbbell}   delay={0.15} />
        <StatCard label="Active Days"     value={`${activeDays}/7`}              sub="days with 5m+" icon={Award}      delay={0.2} accent />
      </div>

      {!hasData && (
        <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }}
          className="card p-8 text-center mb-5">
          <BarChart2 className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h3 className="text-sm font-semibold text-slate-600 mb-1">No activity data yet</h3>
          <p className="text-xs text-slate-400">Start a Live Monitor session to begin tracking activity and posture.</p>
        </motion.div>
      )}

      <div className="grid lg:grid-cols-3 gap-5 mb-5">
        {/* Activity breakdown bar chart */}
        <motion.div initial={{ opacity:0,y:14 }} animate={{ opacity:1,y:0 }} transition={{ duration:.35,delay:.22 }}
          className="lg:col-span-2 card p-5">
          <h2 className="text-sm font-bold text-slate-800 mb-1">Activity Breakdown</h2>
          <p className="text-xs text-slate-400 mb-4">Minutes per activity type — last 7 days</p>
          {weeklyPoints.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={chartData} barSize={8} barGap={2} margin={{ top:4,right:4,left:-20,bottom:0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize:11,fill:"#94a3b8" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize:11,fill:"#94a3b8" }} axisLine={false} tickLine={false} />
                <Tooltip content={<ChartTooltip />} cursor={{ fill:"rgba(241,245,249,.5)" }} />
                <Legend iconType="circle" iconSize={7} wrapperStyle={{ fontSize:11,color:"#94a3b8",paddingTop:8 }} />
                <Bar dataKey="sitting_minutes"  name="sitting"  fill="#94a3b8" radius={[3,3,0,0]} />
                <Bar dataKey="standing_minutes" name="standing" fill="#14b8a6" radius={[3,3,0,0]} />
                <Bar dataKey="walking_minutes"  name="walking"  fill="#06b6d4" radius={[3,3,0,0]} />
                <Bar dataKey="exercise_minutes" name="exercise" fill="#0f766e" radius={[3,3,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="space-y-2.5">{[1,2,3].map(i => <Skeleton key={i} className="h-10" />)}</div>
          )}
        </motion.div>

        {/* Posture pie */}
        <motion.div initial={{ opacity:0,y:14 }} animate={{ opacity:1,y:0 }} transition={{ duration:.35,delay:.27 }}
          className="card p-5">
          <h2 className="text-sm font-bold text-slate-800 mb-1">Posture Distribution</h2>
          <p className="text-xs text-slate-400 mb-4">Today's posture breakdown</p>
          {posturePieData.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={posturePieData} cx="50%" cy="50%" innerRadius={42} outerRadius={70} paddingAngle={3} dataKey="value">
                  {posturePieData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip formatter={(v:number) => [`${v}s`,""]} contentStyle={{ borderRadius:12,border:"1px solid #e2e8f0",fontSize:11 }} />
                <Legend iconType="circle" iconSize={7} wrapperStyle={{ fontSize:11,color:"#94a3b8" }} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex flex-col items-center justify-center h-40">
              <div className="w-12 h-12 rounded-xl bg-slate-50 flex items-center justify-center mb-3">
                <TrendingUp className="w-5 h-5 text-slate-300" />
              </div>
              <p className="text-xs text-slate-400 text-center">Start Live Monitor to track posture</p>
            </div>
          )}
          {postureSummary && (
            <div className="mt-3 pt-3 border-t border-slate-100 space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-slate-500">Dominant posture</span>
                <span className="font-semibold text-slate-700 capitalize">{postureSummary.dominant_posture.replace("_"," ")}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-500">Posture alerts</span>
                <span className={`font-semibold ${postureSummary.total_alerts > 0 ? "text-amber-600" : "text-emerald-600"}`}>
                  {postureSummary.total_alerts}
                </span>
              </div>
            </div>
          )}
        </motion.div>
      </div>

      {/* Sitting vs Active area chart */}
      <motion.div initial={{ opacity:0,y:14 }} animate={{ opacity:1,y:0 }} transition={{ duration:.35,delay:.32 }}
        className="card p-5 mb-5">
        <h2 className="text-sm font-bold text-slate-800 mb-1">Active vs Sitting</h2>
        <p className="text-xs text-slate-400 mb-4">Daily comparison — last 7 days</p>
        {hasData ? (
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={areaData} margin={{ top:4,right:4,left:-20,bottom:0 }}>
              <defs>
                <linearGradient id="gActive"  x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#0f766e" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#0f766e" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gSitting" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#94a3b8" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#94a3b8" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
              <XAxis dataKey="day" tick={{ fontSize:11,fill:"#94a3b8" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize:11,fill:"#94a3b8" }} axisLine={false} tickLine={false} />
              <Tooltip content={<ChartTooltip />} />
              <Legend iconType="circle" iconSize={7} wrapperStyle={{ fontSize:11,color:"#94a3b8",paddingTop:8 }} />
              <Area type="monotone" dataKey="Active"  stroke="#0f766e" strokeWidth={2} fill="url(#gActive)"  dot={{ r:3,fill:"#0f766e" }} />
              <Area type="monotone" dataKey="Sitting" stroke="#94a3b8" strokeWidth={2} fill="url(#gSitting)" dot={{ r:3,fill:"#94a3b8" }} />
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <Skeleton className="h-48 w-full" />
        )}
      </motion.div>

      {/* Insight cards */}
      <div className="grid sm:grid-cols-2 gap-4 mb-5">
        <motion.div initial={{ opacity:0,y:12 }} animate={{ opacity:1,y:0 }} transition={{ duration:.3,delay:.38 }}
          className="card-gradient p-5">
          <h3 className="text-sm font-bold text-teal-800 mb-2">Weekly Summary</h3>
          <div className="space-y-2 text-xs text-teal-700">
            <p>• <span className="font-semibold">{Math.round(totalActive)} min</span> active this week</p>
            <p>• <span className="font-semibold">{Math.round(totalSitting)} min</span> sitting this week</p>
            <p>• <span className="font-semibold">{activeDays} of 7</span> active days</p>
            {totalActive > 0 && (
              <p>• Activity ratio: <span className="font-semibold">
                {Math.round((totalActive / (totalActive + totalSitting)) * 100)}%
              </span></p>
            )}
          </div>
        </motion.div>
        <motion.div initial={{ opacity:0,y:12 }} animate={{ opacity:1,y:0 }} transition={{ duration:.3,delay:.43 }}
          className="card p-5">
          <h3 className="text-sm font-bold text-slate-800 mb-2 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-500" />Recommendations
          </h3>
          <div className="space-y-2 text-xs text-slate-600">
            {totalSitting > totalActive * 2
              ? <p>• You're sitting significantly more than being active. Aim for movement breaks every 30 minutes.</p>
              : <p>• Good balance between sitting and active time this week!</p>
            }
            {activeDays < 4
              ? <p>• Try to be active on at least 4 days per week for optimal health.</p>
              : <p>• Great job staying active on {activeDays} days this week.</p>
            }
            {totalExercise < 150
              ? <p>• Aim for 150+ minutes of moderate exercise per week (WHO guideline).</p>
              : <p>• You've met the weekly exercise recommendation. Keep it up!</p>
            }
          </div>
        </motion.div>
      </div>

      <Disclaimer text="Activity and posture data shown here is derived from monitoring sessions in this app. It is for general wellness awareness and is not a medical assessment." />
    </div>
  );
}
