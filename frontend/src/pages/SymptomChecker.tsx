import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Search, X, ChevronDown, Stethoscope, AlertCircle, Loader2 } from "lucide-react";
import { cn } from "@/utils/cn";
import { usePredict } from "@/hooks/usePredict";
import { useAppToast } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { Disclaimer } from "@/components/ui/Disclaimer";
import type { AgeGroup, Severity } from "@/types";

const SYMPTOMS = [
  "Fever","Headache","Cough","Fatigue","Sore Throat","Nausea","Vomiting","Diarrhea",
  "Chest Pain","Shortness of Breath","Body Pain","Dizziness","Runny Nose","Sneezing",
  "Muscle Pain","Joint Pain","Abdominal Pain","Skin Rash","Chills","Loss of Appetite",
];
const AGE_GROUPS: AgeGroup[] = ["Child (0-12)","Teen (13-17)","Adult (18-60)","Senior (60+)"];
const SEVERITIES: Severity[] = ["Mild","Moderate","Severe"];
const SEVERITY_STYLES: Record<Severity,string> = {
  Mild: "bg-emerald-50 border-emerald-200 text-emerald-700",
  Moderate: "bg-amber-50 border-amber-200 text-amber-700",
  Severe: "bg-red-50 border-red-200 text-red-700",
};

export function SymptomChecker() {
  const navigate = useNavigate();
  const { addToast } = useAppToast();
  const { loading, error, run } = usePredict();
  const [selected, setSelected] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [ageGroup, setAgeGroup] = useState<AgeGroup|"">("");
  const [duration, setDuration] = useState("");
  const [severity, setSeverity] = useState<Severity|"">("");
  const [validationError, setValidationError] = useState("");
  const dropdownRef = useRef<HTMLDivElement>(null);

  const filtered = SYMPTOMS.filter(s => s.toLowerCase().includes(search.toLowerCase()) && !selected.includes(s));

  useEffect(() => {
    function h(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) setDropdownOpen(false);
    }
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  function addSymptom(s: string) { setSelected(p => [...p, s]); setSearch(""); setValidationError(""); }
  function removeSymptom(s: string) { setSelected(p => p.filter(x => x !== s)); }

  async function handleSubmit() {
    if (selected.length === 0) { setValidationError("Please select at least one symptom to continue."); return; }
    setValidationError("");
    const result = await run({
      symptoms: selected.map(s => s.toLowerCase().replace(/ /g,"_")),
      age_group: ageGroup || undefined, duration: duration || undefined, severity: severity || undefined,
    });
    if (result) {
      navigate("/results", { state: { result, symptoms: selected, ageGroup, duration, severity } });
    } else {
      addToast("Prediction failed — is the backend running?", "error");
    }
  }

  return (
    <div className="page-container max-w-2xl">
      <PageHeader title="Symptom Assessment" subtitle="Tell us what you're experiencing." />
      <div className="space-y-5">
        {/* Symptom selector */}
        <motion.div initial={{ opacity:0,y:12 }} animate={{ opacity:1,y:0 }} transition={{ duration:.3,delay:.05 }} className="card p-5">
          <label className="block text-sm font-bold text-slate-800 mb-1">
            Select Symptoms <span className="text-red-500">*</span>
          </label>
          <p className="text-xs text-slate-400 mb-4">Search and select all symptoms you are experiencing.</p>

          {/* Dropdown */}
          <div ref={dropdownRef} className="relative mb-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
              <input data-testid="symptom-search" type="text" value={search}
                onChange={e => { setSearch(e.target.value); setDropdownOpen(true); }}
                onFocus={() => setDropdownOpen(true)}
                placeholder="Search symptoms…" className="input-base pl-9 pr-9" />
              <ChevronDown className={cn("absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none transition-transform", dropdownOpen && "rotate-180")} />
            </div>
            <AnimatePresence>
              {dropdownOpen && filtered.length > 0 && (
                <motion.div initial={{ opacity:0,y:-4 }} animate={{ opacity:1,y:0 }} exit={{ opacity:0,y:-4 }} transition={{ duration:.12 }}
                  className="absolute z-10 mt-1 w-full bg-white border border-slate-200 rounded-xl shadow-card-lg max-h-56 overflow-y-auto">
                  {filtered.map(s => (
                    <button key={s} onMouseDown={e => { e.preventDefault(); addSymptom(s); setDropdownOpen(false); }}
                      className="w-full text-left px-4 py-2.5 text-sm text-slate-700 hover:bg-teal-50 hover:text-teal-700 transition-colors">
                      {s}
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Quick-select chips */}
          <div className="flex flex-wrap gap-2 mb-4">
            {SYMPTOMS.filter(s => !selected.includes(s)).slice(0,10).map(s => (
              <button key={s} onClick={() => addSymptom(s)} className="symptom-chip hover:bg-teal-100">{s}</button>
            ))}
          </div>

          {/* Selected */}
          {selected.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-slate-600">Selected ({selected.length})</span>
                <button onClick={() => setSelected([])} className="text-xs text-slate-400 hover:text-red-500 transition-colors">Clear all</button>
              </div>
              <div className="flex flex-wrap gap-2">
                <AnimatePresence>
                  {selected.map(s => (
                    <motion.span key={s} initial={{ opacity:0,scale:.8 }} animate={{ opacity:1,scale:1 }} exit={{ opacity:0,scale:.8 }}
                      className="symptom-chip symptom-chip-selected">
                      {s}
                      <button onClick={() => removeSymptom(s)} data-testid={`remove-${s}`}
                        className="ml-0.5 hover:bg-teal-600 rounded-full p-0.5"><X className="w-3 h-3" /></button>
                    </motion.span>
                  ))}
                </AnimatePresence>
              </div>
            </div>
          )}

          <AnimatePresence>
            {validationError && (
              <motion.div initial={{ opacity:0,height:0 }} animate={{ opacity:1,height:"auto" }} exit={{ opacity:0,height:0 }}
                className="mt-3 flex items-center gap-2 text-sm text-red-600" data-testid="validation-error">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />{validationError}
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        {/* Optional fields */}
        <motion.div initial={{ opacity:0,y:12 }} animate={{ opacity:1,y:0 }} transition={{ duration:.3,delay:.1 }} className="card p-5">
          <h3 className="text-sm font-bold text-slate-800 mb-4">Additional Info <span className="text-slate-400 font-normal">(optional)</span></h3>
          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">Age Group</label>
              <div className="relative">
                <select value={ageGroup} onChange={e => setAgeGroup(e.target.value as AgeGroup|"")}
                  className="input-base appearance-none pr-8 cursor-pointer">
                  <option value="">Select…</option>
                  {AGE_GROUPS.map(ag => <option key={ag} value={ag}>{ag}</option>)}
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">Duration</label>
              <input type="text" value={duration} onChange={e => setDuration(e.target.value)} placeholder="e.g. 2 days" className="input-base" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">Severity</label>
              <div className="flex gap-2">
                {SEVERITIES.map(s => (
                  <button key={s} onClick={() => setSeverity(severity === s ? "" : s)}
                    className={cn("flex-1 py-2 text-xs font-semibold border rounded-lg transition-all",
                      severity === s ? SEVERITY_STYLES[s] : "bg-white border-slate-200 text-slate-500 hover:bg-slate-50")}>
                    {s}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </motion.div>

        <motion.div initial={{ opacity:0,y:12 }} animate={{ opacity:1,y:0 }} transition={{ duration:.3,delay:.15 }}>
          <Disclaimer />
        </motion.div>

        <motion.div initial={{ opacity:0,y:12 }} animate={{ opacity:1,y:0 }} transition={{ duration:.3,delay:.2 }}>
          <button onClick={handleSubmit} disabled={loading} data-testid="analyze-btn"
            className={cn("w-full flex items-center justify-center gap-2.5 py-3.5 rounded-xl font-bold text-sm transition-all",
              selected.length === 0 ? "bg-slate-100 text-slate-400 cursor-not-allowed" : "bg-teal-700 text-white hover:bg-teal-800 active:scale-[.99]")}>
            {loading ? <><Loader2 className="w-4 h-4 animate-spin" />Analyzing symptoms…</> : <><Stethoscope className="w-4 h-4" />Analyze Symptoms</>}
          </button>
        </motion.div>

        {error && (
          <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }}
            className="flex items-center gap-2 p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />{error}
          </motion.div>
        )}
      </div>
    </div>
  );
}
