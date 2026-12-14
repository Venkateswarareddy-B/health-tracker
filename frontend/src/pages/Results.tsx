import { useLocation, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, RefreshCcw, Save, CheckCircle2, AlertTriangle, Tag } from "lucide-react";
import { ConfidenceBar } from "@/components/ui/ConfidenceBar";
import { Disclaimer } from "@/components/ui/Disclaimer";
import { EmptyState } from "@/components/ui/EmptyState";
import { useAppToast } from "@/components/layout/AppShell";
import { saveAssessment } from "@/utils/storage";
import { formatDateTime, formatConfidence } from "@/utils/format";
import { cn } from "@/utils/cn";
import type { PredictionResponse } from "@/types";

interface LocationState { result: PredictionResponse; symptoms: string[]; ageGroup?: string; duration?: string; severity?: string; }

const RANK_BADGE: Record<number,string> = { 0:"bg-teal-700 text-white", 1:"bg-slate-200 text-slate-700", 2:"bg-slate-100 text-slate-600" };
const RANK_LABEL: Record<number,string> = { 0:"Most Likely", 1:"Possible", 2:"Consider" };

export function Results() {
  const navigate = useNavigate();
  const location = useLocation();
  const { addToast } = useAppToast();
  const state = location.state as LocationState | null;

  if (!state?.result) {
    return (
      <div className="page-container max-w-2xl">
        <EmptyState icon={AlertTriangle} title="No results found"
          description="Please run a symptom assessment first."
          action={<button onClick={() => navigate("/checker")} className="btn-primary">Go to Symptom Checker</button>} />
      </div>
    );
  }

  const { result, symptoms, ageGroup, duration, severity } = state;

  function handleSave() {
    saveAssessment({ id: result.assessment_id, date: result.timestamp, symptoms,
      age_group: ageGroup, duration, severity, predictions: result.predictions, disclaimer: result.disclaimer });
    addToast("Assessment saved successfully.", "success");
  }

  if (!result.predictions?.length) {
    return (
      <div className="page-container max-w-2xl">
        <EmptyState icon={AlertTriangle} title="No predictions returned"
          description="The model could not find matching conditions. Try different symptoms."
          action={<div className="flex gap-3"><button onClick={() => navigate("/checker")} className="btn-primary"><RefreshCcw className="w-4 h-4" />Try Again</button><button onClick={() => navigate("/")} className="btn-secondary">Dashboard</button></div>} />
      </div>
    );
  }

  return (
    <div className="page-container max-w-2xl">
      {/* Header */}
      <motion.div initial={{ opacity:0,y:-8 }} animate={{ opacity:1,y:0 }} transition={{ duration:.3 }}
        className="flex items-start justify-between gap-4 mb-7">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Your Assessment Results</h1>
          <p className="mt-1 text-sm text-slate-500">{formatDateTime(result.timestamp)}</p>
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 bg-teal-50 border border-teal-200 rounded-full">
          <CheckCircle2 className="w-3.5 h-3.5 text-teal-600" />
          <span className="text-xs font-semibold text-teal-700">AI Analyzed</span>
        </div>
      </motion.div>

      {/* Symptoms analyzed */}
      <motion.div initial={{ opacity:0,y:12 }} animate={{ opacity:1,y:0 }} transition={{ duration:.3,delay:.05 }} className="card p-5 mb-5">
        <div className="flex items-center gap-2 mb-3">
          <Tag className="w-4 h-4 text-slate-500" />
          <h3 className="text-sm font-bold text-slate-800">Symptoms Analyzed ({symptoms.length})</h3>
        </div>
        <div className="flex flex-wrap gap-2">
          {symptoms.map(s => <span key={s} className="badge-slate">{s}</span>)}
        </div>
        {(ageGroup || duration || severity) && (
          <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap gap-3 text-xs text-slate-500">
            {ageGroup && <span>Age: {ageGroup}</span>}{duration && <span>Duration: {duration}</span>}{severity && <span>Severity: {severity}</span>}
          </div>
        )}
        {result.unknown_symptoms.length > 0 && (
          <p className="mt-3 pt-3 border-t border-slate-100 text-xs text-amber-600">
            {result.unknown_symptoms.length} symptom(s) not in training set were excluded.
          </p>
        )}
      </motion.div>

      {/* Result cards */}
      <div className="space-y-4 mb-5">
        {result.predictions.map((p, i) => (
          <motion.div key={p.condition} initial={{ opacity:0,y:16 }} animate={{ opacity:1,y:0 }}
            transition={{ duration:.35,delay:.1+i*.08 }}
            className={cn("card p-5", i === 0 && "ring-2 ring-teal-200")}>
            <div className="flex items-start justify-between gap-3 mb-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className={cn("text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wide", RANK_BADGE[i])}>{RANK_LABEL[i]}</span>
                  {i === 0 && <span className="text-[10px] text-teal-600 font-semibold">Highest match</span>}
                </div>
                <h2 className="text-base font-bold text-slate-900 mt-2">{p.condition}</h2>
              </div>
              <div className="flex-shrink-0 text-right">
                <span className={cn("text-xl font-bold",
                  p.confidence >= 0.65 ? "text-teal-700" : p.confidence >= 0.4 ? "text-amber-600" : "text-slate-500")}>
                  {formatConfidence(p.confidence)}
                </span>
                <p className="text-[10px] text-slate-400 mt-0.5">confidence</p>
              </div>
            </div>
            <ConfidenceBar confidence={p.confidence} delay={0.2+i*.08} />
            <p className="mt-4 text-sm text-slate-600 leading-relaxed">{p.description}</p>
            {p.associated_symptoms.length > 0 && (
              <div className="mt-4 pt-3 border-t border-slate-100">
                <p className="text-xs font-semibold text-slate-500 mb-2">Common associated symptoms</p>
                <div className="flex flex-wrap gap-1.5">
                  {p.associated_symptoms.slice(0,5).map(s => (
                    <span key={s} className="text-[10px] px-2 py-0.5 bg-slate-50 text-slate-500 rounded-full">{s.replace(/_/g," ")}</span>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        ))}
      </div>

      <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} transition={{ duration:.3,delay:.4 }} className="mb-6">
        <Disclaimer text={result.disclaimer} />
      </motion.div>

      <motion.div initial={{ opacity:0,y:8 }} animate={{ opacity:1,y:0 }} transition={{ duration:.3,delay:.45 }} className="flex flex-wrap gap-3">
        <button onClick={handleSave} className="btn-primary"><Save className="w-4 h-4" />Save Results</button>
        <button onClick={() => navigate("/checker")} className="btn-secondary"><RefreshCcw className="w-4 h-4" />Analyze Again</button>
        <button onClick={() => navigate("/")} className="btn-ghost"><ArrowLeft className="w-4 h-4" />Dashboard</button>
      </motion.div>
    </div>
  );
}
