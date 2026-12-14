import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { ClipboardList, Trash2, Eye, Search, ChevronDown, ChevronUp } from "lucide-react";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeader } from "@/components/ui/PageHeader";
import { ConfidenceBar } from "@/components/ui/ConfidenceBar";
import { Disclaimer } from "@/components/ui/Disclaimer";
import { useAssessments } from "@/hooks/useAssessments";
import { useAppToast } from "@/components/layout/AppShell";
import { formatDate, formatConfidence } from "@/utils/format";
import type { Assessment } from "@/types";

function AssessmentCard({ assessment, onDelete }: { assessment: Assessment; onDelete: (id: string) => void }) {
  const [expanded, setExpanded] = useState(false);
  const top = assessment.predictions[0];
  return (
    <motion.div layout initial={{ opacity:0,y:12 }} animate={{ opacity:1,y:0 }} exit={{ opacity:0,scale:.97 }} transition={{ duration:.22 }} className="card overflow-hidden">
      <div className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-medium text-slate-500">{formatDate(assessment.date)}</span>
              {assessment.severity && <span className="badge-slate">{assessment.severity}</span>}
            </div>
            <h3 className="text-sm font-bold text-slate-900">{top?.condition ?? "No prediction"}</h3>
            <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">{assessment.symptoms.join(", ")}</p>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            {top && <span className="text-sm font-bold text-teal-700">{formatConfidence(top.confidence)}</span>}
            <button onClick={() => setExpanded(e => !e)} className="btn-icon" aria-label="Toggle details">
              {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
            <button onClick={() => onDelete(assessment.id)} className="btn-icon hover:bg-red-50 hover:text-red-500" aria-label="Delete assessment">
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
      <AnimatePresence>
        {expanded && (
          <motion.div initial={{ height:0,opacity:0 }} animate={{ height:"auto",opacity:1 }} exit={{ height:0,opacity:0 }}
            transition={{ duration:.2 }} className="overflow-hidden border-t border-slate-100">
            <div className="p-5 space-y-4">
              <div>
                <p className="text-xs font-semibold text-slate-500 mb-2">Symptoms ({assessment.symptoms.length})</p>
                <div className="flex flex-wrap gap-1.5">
                  {assessment.symptoms.map(s => <span key={s} className="badge-slate">{s}</span>)}
                </div>
              </div>
              <div className="space-y-3">
                <p className="text-xs font-semibold text-slate-500">Predicted Conditions</p>
                {assessment.predictions.map((p, i) => (
                  <div key={p.condition} className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-slate-800">{p.condition}</span>
                      <span className="text-xs text-slate-500">{i===0?"Most likely":i===1?"Possible":"Consider"}</span>
                    </div>
                    <ConfidenceBar confidence={p.confidence} />
                  </div>
                ))}
              </div>
              {(assessment.age_group || assessment.duration || assessment.severity) && (
                <div className="pt-2 border-t border-slate-100 flex flex-wrap gap-4 text-xs text-slate-500">
                  {assessment.age_group && <span>Age: {assessment.age_group}</span>}
                  {assessment.duration && <span>Duration: {assessment.duration}</span>}
                  {assessment.severity && <span>Severity: {assessment.severity}</span>}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

export function History() {
  const navigate = useNavigate();
  const { addToast } = useAppToast();
  const { assessments, remove, clearAll } = useAssessments();
  const [search, setSearch] = useState("");
  const [confirmClear, setConfirmClear] = useState(false);

  const filtered = assessments.filter(a => {
    const q = search.toLowerCase();
    return a.symptoms.some(s => s.toLowerCase().includes(q)) || a.predictions.some(p => p.condition.toLowerCase().includes(q));
  });

  function handleDelete(id: string) { remove(id); addToast("Assessment deleted.", "info"); }
  function handleClearAll() {
    if (!confirmClear) { setConfirmClear(true); setTimeout(() => setConfirmClear(false), 3000); return; }
    clearAll(); setConfirmClear(false); addToast("All assessments cleared.", "info");
  }

  return (
    <div className="page-container max-w-2xl">
      <PageHeader title="Assessment History" subtitle="Your previously saved symptom assessments."
        action={assessments.length > 0
          ? <button onClick={handleClearAll} className={cn("btn-ghost text-xs", confirmClear && "text-red-500 hover:bg-red-50")}>
              <Trash2 className="w-3.5 h-3.5" />{confirmClear ? "Confirm clear all?" : "Clear history"}
            </button>
          : undefined} />

      {assessments.length === 0 ? (
        <EmptyState icon={ClipboardList} title="No assessments saved"
          description="Your saved assessments will appear here."
          action={<button onClick={() => navigate("/checker")} className="btn-primary">Check My Symptoms</button>} />
      ) : (
        <div className="space-y-5">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input type="text" value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Search by symptom or condition…" className="input-base pl-9" />
          </div>
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>{filtered.length} assessment{filtered.length !== 1 ? "s" : ""}</span>
            <Eye className="w-3.5 h-3.5" />
          </div>
          {filtered.length === 0
            ? <p className="text-center py-12 text-sm text-slate-400">No assessments match your search.</p>
            : <div className="space-y-3">
                <AnimatePresence mode="popLayout">
                  {filtered.map(a => <AssessmentCard key={a.id} assessment={a} onDelete={handleDelete} />)}
                </AnimatePresence>
              </div>
          }
          <Disclaimer />
        </div>
      )}
    </div>
  );
}

function cn(...args: (string|boolean|undefined)[]): string {
  return args.filter(Boolean).join(" ");
}
