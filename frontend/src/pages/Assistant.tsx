import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Bot, Send, Trash2, Sparkles, User, AlertTriangle,
  CheckCircle2, ChevronDown, Loader2, Zap, Calendar,
  Activity, TrendingUp, MessageSquare,
} from "lucide-react";
import { useAgentStore } from "@/stores/agentStore";
import { PageHeader } from "@/components/ui/PageHeader";
import { Disclaimer } from "@/components/ui/Disclaimer";
import { cn } from "@/utils/cn";
import type { ChatMessage, WellnessPlanItem } from "@/types";

// ---- Suggested prompts ----
const SUGGESTED_PROMPTS = [
  { label: "Activity summary",   text: "How active was I this week?",             icon: Activity },
  { label: "Posture tips",       text: "Give me posture improvement tips.",        icon: TrendingUp },
  { label: "Wellness plan",      text: "Create a daily wellness plan for me.",     icon: Calendar },
  { label: "Reduce sitting",     text: "What can I do to reduce prolonged sitting?", icon: Zap },
];

// ---- Message bubble ----
function MessageBubble({ msg }: { msg: ChatMessage }) {
  const isUser = msg.role === "user";
  return (
    <motion.div
      initial={{ opacity: 0, y: 10, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.2 }}
      className={cn("flex gap-3 max-w-[88%]", isUser ? "ml-auto flex-row-reverse" : "mr-auto")}
    >
      {/* Avatar */}
      <div className={cn(
        "flex-shrink-0 w-8 h-8 rounded-xl flex items-center justify-center mt-0.5",
        isUser ? "bg-teal-700 text-white" : "bg-gradient-to-br from-teal-50 to-cyan-50 border border-teal-100"
      )}>
        {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4 text-teal-600" />}
      </div>

      {/* Bubble */}
      <div className={cn(
        "rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-sm",
        isUser
          ? "bg-teal-700 text-white rounded-tr-sm"
          : "bg-white border border-slate-100 text-slate-800 rounded-tl-sm"
      )}>
        {/* Render markdown-lite: bold **text** */}
        <p className="whitespace-pre-wrap" dangerouslySetInnerHTML={{
          __html: msg.content
            .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
            .replace(/⚠️/g, '<span class="text-amber-500">⚠️</span>')
        }} />
        {/* Meta tags */}
        {!isUser && (
          <div className="flex flex-wrap items-center gap-2 mt-2 pt-2 border-t border-slate-100">
            {msg.agent_used && (
              <span className="text-[10px] text-slate-400 font-medium capitalize">
                {msg.agent_used.replace("_agent","").replace("_"," ")} agent
              </span>
            )}
            {msg.is_fallback && (
              <span className="badge badge-amber text-[10px] py-0">Rule-based</span>
            )}
            {msg.is_fallback === false && (
              <span className="badge badge-teal text-[10px] py-0">AI</span>
            )}
          </div>
        )}
      </div>
    </motion.div>
  );
}

// ---- Typing indicator ----
function TypingIndicator() {
  return (
    <motion.div initial={{ opacity:0,y:8 }} animate={{ opacity:1,y:0 }} exit={{ opacity:0,y:8 }}
      className="flex gap-3 mr-auto">
      <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-teal-50 to-cyan-50 border border-teal-100 flex items-center justify-center">
        <Bot className="w-4 h-4 text-teal-600" />
      </div>
      <div className="bg-white border border-slate-100 rounded-2xl rounded-tl-sm px-4 py-3 flex items-center gap-1.5 shadow-sm">
        {[0,0.15,0.3].map((delay,i) => (
          <motion.span key={i} className="w-1.5 h-1.5 rounded-full bg-teal-400"
            animate={{ y:[0,-4,0] }} transition={{ duration:.6, delay, repeat:Infinity }} />
        ))}
      </div>
    </motion.div>
  );
}

// ---- Wellness plan card ----
function WellnessPlanCard() {
  const { currentPlan, generatePlan, planLoading } = useAgentStore();
  const [expanded, setExpanded] = useState(false);
  const [focusArea, setFocusArea] = useState<"general"|"activity"|"posture">("general");

  if (!currentPlan && !planLoading) {
    return (
      <div className="card p-5">
        <h3 className="text-sm font-bold text-slate-800 mb-1 flex items-center gap-2">
          <Calendar className="w-4 h-4 text-teal-600" />Wellness Plan
        </h3>
        <p className="text-xs text-slate-400 mb-4">Generate a personalized daily wellness schedule.</p>
        <div className="flex gap-2 mb-4 flex-wrap">
          {(["general","activity","posture"] as const).map(fa => (
            <button key={fa} onClick={() => setFocusArea(fa)}
              className={cn("text-xs px-3 py-1.5 rounded-lg font-medium border transition-colors capitalize",
                focusArea === fa ? "bg-teal-700 text-white border-teal-700" : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50")}>
              {fa}
            </button>
          ))}
        </div>
        <button onClick={() => generatePlan(focusArea)} className="btn-primary w-full justify-center">
          <Sparkles className="w-4 h-4" />Generate Plan
        </button>
      </div>
    );
  }

  if (planLoading) {
    return (
      <div className="card p-5 flex items-center justify-center gap-3 py-10">
        <Loader2 className="w-5 h-5 animate-spin text-teal-600" />
        <span className="text-sm text-slate-500">Generating your plan…</span>
      </div>
    );
  }

  if (!currentPlan) return null;

  return (
    <div className="card p-5">
      <div className="flex items-start justify-between gap-2 mb-3">
        <div>
          <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
            <Calendar className="w-4 h-4 text-teal-600" />Daily Wellness Plan
          </h3>
          <p className="text-xs text-slate-400 mt-0.5 capitalize">{currentPlan.focus_area} focus</p>
        </div>
        <div className="flex items-center gap-1.5">
          {currentPlan.is_fallback && <span className="badge-amber text-[10px]">Rule-based</span>}
          <button onClick={() => setExpanded(e => !e)} className="btn-icon">
            <ChevronDown className={cn("w-4 h-4 transition-transform", expanded && "rotate-180")} />
          </button>
        </div>
      </div>
      <p className="text-xs text-slate-600 leading-relaxed mb-3">{currentPlan.summary}</p>
      <AnimatePresence>
        {expanded && (
          <motion.div initial={{ height:0,opacity:0 }} animate={{ height:"auto",opacity:1 }} exit={{ height:0,opacity:0 }}
            transition={{ duration:.2 }} className="overflow-hidden">
            <div className="space-y-2 mt-2 border-t border-slate-100 pt-3">
              {currentPlan.items.map((item: WellnessPlanItem, i: number) => (
                <div key={i} className="flex gap-3 p-3 bg-slate-50 rounded-xl">
                  <div className="flex-shrink-0 text-center">
                    <span className="text-xs font-mono font-bold text-teal-700">{item.time}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-slate-800">{item.activity}</p>
                    <p className="text-[10px] text-slate-400 mt-0.5">{item.duration_minutes}min · {item.rationale}</p>
                  </div>
                  <span className="badge-slate text-[10px] flex-shrink-0 self-start capitalize">{item.category}</span>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <button onClick={() => expanded ? setExpanded(false) : setExpanded(true)}
        className="btn-ghost text-xs w-full justify-center mt-2 gap-1.5">
        {expanded ? "Show less" : `Show all ${currentPlan.items.length} items`}
        <ChevronDown className={cn("w-3.5 h-3.5 transition-transform", expanded && "rotate-180")} />
      </button>
    </div>
  );
}

// ---- Main page ----
export function Assistant() {
  const { messages, loading, error, agentStatus, sendMessage, clearConversation, fetchStatus } = useAgentStore();
  const [input, setInput] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => { fetchStatus(); }, [fetchStatus]);
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  function handleSend() {
    const text = input.trim();
    if (!text || loading) return;
    setInput("");
    sendMessage(text);
    if (textareaRef.current) textareaRef.current.style.height = "auto";
  }

  function handleKey(e: React.KeyboardEvent) {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); }
  }

  function handleTextarea(e: React.ChangeEvent<HTMLTextAreaElement>) {
    setInput(e.target.value);
    e.target.style.height = "auto";
    e.target.style.height = `${Math.min(e.target.scrollHeight, 120)}px`;
  }

  return (
    <div className="page-container">
      <PageHeader
        title="AI Health Assistant"
        subtitle="Ask anything about your activity, posture, and wellness."
        badge={
          agentStatus && (
            <span className={cn("flex items-center gap-1.5",
              agentStatus.llm_available ? "text-emerald-600" : "text-amber-600")}>
              {agentStatus.llm_available
                ? <><CheckCircle2 className="w-3.5 h-3.5" /><span className="text-xs font-semibold">{agentStatus.llm_provider}</span></>
                : <><AlertTriangle className="w-3.5 h-3.5" /><span className="text-xs font-semibold">Rule-based fallback</span></>
              }
            </span>
          )
        }
        action={
          messages.length > 0 && (
            <button onClick={clearConversation} className="btn-ghost text-xs gap-1.5">
              <Trash2 className="w-3.5 h-3.5" />Clear
            </button>
          )
        }
      />

      <div className="grid lg:grid-cols-3 gap-5">
        {/* Chat column */}
        <div className="lg:col-span-2 flex flex-col gap-4">
          {/* Chat window */}
          <div className="card flex flex-col h-[520px]">
            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-hide">
              {messages.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center px-4">
                  <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-teal-50 to-cyan-50 border border-teal-100 flex items-center justify-center mb-4">
                    <Bot className="w-8 h-8 text-teal-600" />
                  </div>
                  <h3 className="text-sm font-bold text-slate-800 mb-1">HealthTrack AI Assistant</h3>
                  <p className="text-xs text-slate-400 max-w-xs leading-relaxed">
                    Ask me about your activity patterns, posture habits, or request a personalized wellness plan.
                  </p>
                  {agentStatus?.fallback_active && (
                    <div className="mt-4 flex items-center gap-2 px-3 py-2 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-700">
                      <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" />
                      Running with rule-based responses. Add an API key for LLM responses.
                    </div>
                  )}
                </div>
              ) : (
                <>
                  <AnimatePresence initial={false}>
                    {messages.map(msg => <MessageBubble key={msg.id} msg={msg} />)}
                  </AnimatePresence>
                  {loading && <TypingIndicator />}
                </>
              )}
              <div ref={bottomRef} />
            </div>

            {/* Error bar */}
            {error && (
              <div className="px-4 py-2.5 bg-red-50 border-t border-red-200 flex items-center gap-2">
                <AlertTriangle className="w-3.5 h-3.5 text-red-500 flex-shrink-0" />
                <p className="text-xs text-red-700">Backend connection failed — is the server running?</p>
              </div>
            )}

            {/* Input */}
            <div className="p-3 border-t border-slate-100">
              <div className="flex gap-2 items-end">
                <textarea
                  ref={textareaRef}
                  value={input}
                  onChange={handleTextarea}
                  onKeyDown={handleKey}
                  placeholder="Ask about your health, activity, posture, or wellness…"
                  rows={1}
                  className="flex-1 input-base resize-none min-h-[42px] max-h-[120px] leading-relaxed py-2.5"
                  style={{ height: "42px" }}
                />
                <button onClick={handleSend} disabled={!input.trim() || loading}
                  className={cn("flex-shrink-0 w-10 h-10 rounded-xl flex items-center justify-center transition-all",
                    input.trim() && !loading
                      ? "bg-teal-700 text-white hover:bg-teal-800 active:scale-95"
                      : "bg-slate-100 text-slate-400 cursor-not-allowed")}>
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                </button>
              </div>
              <p className="text-[10px] text-slate-400 mt-1.5 text-center">
                Press Enter to send · Shift+Enter for new line · Educational use only
              </p>
            </div>
          </div>

          {/* Suggested prompts */}
          <div>
            <p className="text-xs font-semibold text-slate-500 mb-2.5 flex items-center gap-1.5">
              <MessageSquare className="w-3.5 h-3.5" />Suggested questions
            </p>
            <div className="grid sm:grid-cols-2 gap-2">
              {SUGGESTED_PROMPTS.map(({ label, text, icon: Icon }) => (
                <button key={label} onClick={() => sendMessage(text)} disabled={loading}
                  className="card-hover flex items-center gap-3 p-3.5 text-left disabled:opacity-50">
                  <div className="w-7 h-7 rounded-lg bg-teal-50 flex items-center justify-center flex-shrink-0">
                    <Icon className="w-3.5 h-3.5 text-teal-600" />
                  </div>
                  <span className="text-xs font-medium text-slate-700">{text}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right sidebar */}
        <div className="space-y-4">
          <WellnessPlanCard />

          {/* Agent status */}
          {agentStatus && (
            <div className="card p-5">
              <h3 className="text-sm font-bold text-slate-800 mb-3 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-teal-600" />Agent System
              </h3>
              <div className="space-y-2.5">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-500">LLM</span>
                  <span className={cn("font-semibold capitalize", agentStatus.llm_available ? "text-emerald-600" : "text-amber-600")}>
                    {agentStatus.llm_available ? agentStatus.llm_provider : "Fallback"}
                  </span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-slate-500">Agents</span>
                  <span className="font-semibold text-slate-700">{agentStatus.agents_registered.length}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-slate-500">Tools</span>
                  <span className="font-semibold text-slate-700">{agentStatus.tools_registered.length}</span>
                </div>
              </div>
              <div className="mt-3 pt-3 border-t border-slate-100">
                <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wide mb-2">Agents</p>
                <div className="flex flex-wrap gap-1.5">
                  {agentStatus.agents_registered.map(a => (
                    <span key={a} className="badge-slate capitalize text-[10px]">
                      {a.replace("_agent","").replace("_"," ")}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          <Disclaimer text="AI responses are for general wellness information only. They are not medical advice. Consult a healthcare professional for any medical concerns." />
        </div>
      </div>
    </div>
  );
}
