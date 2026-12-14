import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Activity, Stethoscope, ArrowRight, Video, Bot,
  BarChart2, TrendingUp, Calendar, Timer, Dumbbell,
  ShieldCheck, Zap, Heart,
} from "lucide-react";
import { StatCard } from "@/components/ui/StatCard";
import { ActivityBarChart } from "@/components/charts/ActivityChart";
import { Skeleton } from "@/components/ui/Skeleton";
import { useActivityStore } from "@/stores/activityStore";
import { usePostureStore } from "@/stores/postureStore";
import { getAssessments } from "@/utils/storage";
import { formatDate } from "@/utils/format";
import { cn } from "@/utils/cn";

const fadeUp = { initial: { opacity: 0, y: 14 }, animate: { opacity: 1, y: 0 } };

function QuickAction({ icon: Icon, label, desc, to, color = "teal", delay = 0 }: {
  icon: React.ElementType; label: string; desc: string; to: string; color?: string; delay?: number;
}) {
  const navigate = useNavigate();
  const colorMap: Record<string, string> = {
    teal:  "bg-teal-50 text-teal-700 group-hover:bg-teal-100",
    cyan:  "bg-cyan-50 text-cyan-700 group-hover:bg-cyan-100",
    violet:"bg-violet-50 text-violet-700 group-hover:bg-violet-100",
    slate: "bg-slate-100 text-slate-600 group-hover:bg-slate-200",
  };
  return (
    <motion.button variants={fadeUp} initial="initial" animate="animate"
      transition={{ duration: .3, delay }}
      onClick={() => navigate(to)}
      className="card-hover group w-full text-left p-5 flex items-start gap-4">
      <div className={cn("flex-shrink-0 w-10 h-10 rounded-xl flex items-center justify-center transition-colors", colorMap[color] ?? colorMap.teal)}>
        <Icon className="w-5 h-5" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-slate-800 group-hover:text-teal-700 transition-colors">{label}</p>
        <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">{desc}</p>
      </div>
      <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-teal-500 transition-colors flex-shrink-0 mt-0.5" />
    </motion.button>
  );
}

export function Dashboard() {
  const navigate = useNavigate();
  const { todaySummary, weeklyPoints, fetchTodaySummary, fetchWeeklyPoints } = useActivityStore();
  const { summary: postureSummary, fetchSummary: fetchPosture } = usePostureStore();
  const assessments = getAssessments();

  useEffect(() => {
    fetchTodaySummary();
    fetchWeeklyPoints();
    fetchPosture();
  }, [fetchTodaySummary, fetchWeeklyPoints, fetchPosture]);

  const totalActiveMin = todaySummary
    ? Math.round((todaySummary.standing_seconds + todaySummary.walking_seconds + todaySummary.exercise_seconds) / 60)
    : 0;
  const sittingMin = todaySummary ? Math.round(todaySummary.sitting_seconds / 60) : 0;
  const lastAssessDate = assessments[0]?.date ? formatDate(assessments[0].date) : "None yet";

  return (
    <div className="page-container">
      {/* Header */}
      <motion.div variants={fadeUp} initial="initial" animate="animate" transition={{ duration: .3 }} className="mb-7">
        <div className="flex items-center gap-2 mb-1">
          <Heart className="w-5 h-5 text-teal-600" />
          <h1 className="text-xl font-bold text-slate-900">
            Your Health. <span className="text-gradient">Your Movement.</span>
          </h1>
        </div>
        <p className="text-sm text-slate-500">AI-powered health & fitness intelligence.</p>
      </motion.div>

      {/* Stats row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        <StatCard label="Active Today" value={`${totalActiveMin}m`} sub="standing + walking + exercise" icon={Activity} delay={0.05} />
        <StatCard label="Sitting Today" value={`${sittingMin}m`} sub={sittingMin > 240 ? "Consider a break" : "Looking good"} icon={Timer} delay={0.1} />
        <StatCard label="Assessments" value={assessments.length} sub={`Last: ${lastAssessDate}`} icon={Stethoscope} delay={0.15} />
        <StatCard label="Posture Alerts" value={postureSummary?.total_alerts ?? 0} sub="today" icon={TrendingUp} delay={0.2} accent />
      </div>

      <div className="grid lg:grid-cols-5 gap-5 mb-5">
        {/* Activity chart */}
        <motion.div variants={fadeUp} initial="initial" animate="animate" transition={{ duration:.35, delay:.22 }}
          className="lg:col-span-3 card p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-bold text-slate-800">Weekly Activity</h2>
              <p className="text-xs text-slate-400 mt-0.5">Last 7 days — minutes per activity type</p>
            </div>
            <button onClick={() => navigate("/analytics")} className="btn-ghost text-xs gap-1.5">
              Full report <ArrowRight className="w-3 h-3" />
            </button>
          </div>
          {weeklyPoints.length > 0
            ? <ActivityBarChart data={weeklyPoints} height={200} />
            : <div className="space-y-2.5 pt-2">{[1,2,3].map(i=><Skeleton key={i} className="h-8 w-full" />)}</div>
          }
        </motion.div>

        {/* Right column */}
        <motion.div variants={fadeUp} initial="initial" animate="animate" transition={{ duration:.35, delay:.27 }}
          className="lg:col-span-2 space-y-4">
          {/* Posture status */}
          <div className="card p-5">
            <h3 className="text-sm font-bold text-slate-800 mb-3">Today's Posture</h3>
            {postureSummary ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-500">Dominant posture</span>
                  <span className={cn("badge capitalize",
                    postureSummary.dominant_posture === "upright" ? "badge-green" :
                    postureSummary.dominant_posture === "slouching" ? "badge-amber" : "badge-slate")}>
                    {postureSummary.dominant_posture.replace("_"," ")}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-500">Alerts</span>
                  <span className={cn("badge", postureSummary.total_alerts > 0 ? "badge-amber" : "badge-green")}>
                    {postureSummary.total_alerts}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-500">Avg confidence</span>
                  <span className="text-xs font-semibold text-slate-700">
                    {postureSummary.average_confidence > 0
                      ? `${Math.round(postureSummary.average_confidence * 100)}%`
                      : "—"}
                  </span>
                </div>
              </div>
            ) : (
              <div className="text-center py-4">
                <div className="w-8 h-8 rounded-lg bg-teal-50 flex items-center justify-center mx-auto mb-2">
                  <Video className="w-4 h-4 text-teal-600" />
                </div>
                <p className="text-xs text-slate-400">Start Live Monitor to track posture</p>
                <button onClick={() => navigate("/monitor")} className="text-xs text-teal-600 hover:text-teal-700 font-medium mt-1">
                  Open monitor →
                </button>
              </div>
            )}
          </div>

          {/* Recent assessments */}
          <div className="card p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-slate-800">Recent Assessments</h3>
              {assessments.length > 0 && (
                <button onClick={() => navigate("/history")} className="text-xs text-teal-600 hover:text-teal-700 font-medium">View all</button>
              )}
            </div>
            {assessments.length === 0 ? (
              <div className="text-center py-4">
                <p className="text-xs text-slate-400">No assessments yet</p>
                <button onClick={() => navigate("/checker")} className="text-xs text-teal-600 font-medium mt-1">Start first →</button>
              </div>
            ) : (
              <div className="space-y-2">
                {assessments.slice(0,3).map(a => (
                  <div key={a.id} className="flex items-center justify-between gap-2 py-1.5 border-b border-slate-50 last:border-0">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-700 truncate">{a.predictions[0]?.condition ?? "No result"}</p>
                      <p className="text-[10px] text-slate-400">{formatDate(a.date)}</p>
                    </div>
                    {a.predictions[0] && (
                      <span className="badge-teal flex-shrink-0">{Math.round(a.predictions[0].confidence*100)}%</span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </motion.div>
      </div>

      {/* Quick actions */}
      <div>
        <h2 className="section-title">Quick Actions</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <QuickAction icon={Video}      label="Live Monitor"    desc="Start real-time pose & posture detection"       to="/monitor"   color="teal"   delay={0.3} />
          <QuickAction icon={Stethoscope}label="Check Symptoms"  desc="AI-powered symptom assessment"                 to="/checker"   color="cyan"   delay={0.35} />
          <QuickAction icon={Bot}        label="Ask Health AI"   desc="Chat with your intelligent health assistant"   to="/assistant" color="violet" delay={0.4} />
          <QuickAction icon={BarChart2}  label="View Analytics"  desc="Activity trends, posture breakdown & insights" to="/analytics" color="slate"  delay={0.45} />
        </div>
      </div>

      {/* Safety banner */}
      <motion.div variants={fadeUp} initial="initial" animate="animate" transition={{ duration:.3, delay:.5 }}
        className="mt-5 flex items-center gap-3 p-4 bg-teal-50 border border-teal-100 rounded-2xl">
        <ShieldCheck className="w-4 h-4 text-teal-600 flex-shrink-0" />
        <p className="text-xs text-teal-700 leading-relaxed">
          <span className="font-semibold">Educational tool only.</span> HealthTrack AI provides general wellness information.
          It is not a medical diagnostic tool. Consult a healthcare professional for any medical concerns.
        </p>
      </motion.div>
    </div>
  );
}
