import { motion } from "framer-motion";
import { Brain, ShieldCheck, Database, BarChart2, AlertTriangle, Lock, Heart, Code2, Bot, Video } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";

const fadeUp = { initial:{ opacity:0,y:12 }, animate:{ opacity:1,y:0 } };

function Section({ icon:Icon, title, children, delay }: { icon:React.ElementType; title:string; children:React.ReactNode; delay:number }) {
  return (
    <motion.div variants={fadeUp} initial="initial" animate="animate" transition={{ duration:.3,delay }} className="card p-6">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-9 h-9 rounded-xl bg-teal-50 flex items-center justify-center">
          <Icon className="w-[18px] h-[18px] text-teal-700" />
        </div>
        <h2 className="text-sm font-bold text-slate-900">{title}</h2>
      </div>
      <div className="text-sm text-slate-600 leading-relaxed space-y-2">{children}</div>
    </motion.div>
  );
}

export function About() {
  return (
    <div className="page-container max-w-2xl">
      <PageHeader title="About HealthTrack AI" subtitle="Transparency, safety, and how this platform works." />
      <div className="space-y-4">
        <Section icon={Heart} title="What is HealthTrack AI?" delay={.05}>
          <p>HealthTrack AI is an agentic AI healthcare & fitness intelligence platform that combines symptom assessment, real-time computer vision posture monitoring, activity tracking, and an AI health assistant.</p>
          <p>It is an educational demonstration — not a medical device or certified diagnostic tool.</p>
        </Section>

        <Section icon={Brain} title="How the ML Model Works" delay={.1}>
          <p>The symptom checker uses a <span className="font-semibold text-slate-800">OneVsRest Logistic Regression</span> classifier trained on a synthetic dataset of ~160 symptom-condition records covering 11 common conditions.</p>
          <p>Confidence scores are model output probabilities — they indicate relative pattern match, <span className="font-semibold">not clinical disease probability</span>.</p>
        </Section>

        <Section icon={Video} title="Computer Vision Monitoring" delay={.15}>
          <p>Live Monitor uses <span className="font-semibold text-slate-800">MediaPipe Pose Landmarker</span> to detect 33 body landmarks in real time via your webcam.</p>
          <p>Posture is classified using joint angles (torso angle, hip-knee angle, forward lean) into categories: upright, sitting, standing, slouching, forward lean.</p>
          <p><span className="font-semibold">Privacy:</span> All video processing runs locally in your browser. No video is stored or transmitted.</p>
        </Section>

        <Section icon={Bot} title="Agentic AI Assistant" delay={.2}>
          <p>The AI assistant uses a <span className="font-semibold text-slate-800">LangGraph multi-agent workflow</span> with 5 specialized agents: Health, Activity, Posture, Symptom, and Wellness.</p>
          <p>When an LLM API key is configured (OpenAI or Anthropic), agents use that provider. Without a key, a deterministic rule-based fallback generates responses. The UI clearly labels which mode is active.</p>
          <p>Agents have access to real application data via tools — they never fabricate activity or posture numbers.</p>
        </Section>

        <Section icon={Database} title="Dataset & Training" delay={.25}>
          <p>The training data is a <span className="font-semibold text-slate-800">synthetic, hand-crafted dataset</span> not derived from real patient records. Conditions covered:</p>
          <div className="flex flex-wrap gap-1.5 mt-2">
            {["Common Cold","Influenza","Migraine","Allergic Rhinitis","Gastroenteritis","Tension Headache","Sinusitis","Viral Fever","Food Poisoning","Bronchitis","Allergic Reaction"].map(c => (
              <span key={c} className="text-[11px] px-2.5 py-1 bg-teal-50 text-teal-700 rounded-full border border-teal-200">{c}</span>
            ))}
          </div>
        </Section>

        <Section icon={Lock} title="Data Privacy" delay={.3}>
          <p>HealthTrack AI does <span className="font-semibold">not</span> collect, store, or transmit personally identifiable information.</p>
          <p>Symptom assessments are saved in your browser's localStorage. Activity and posture data is stored in the backend's in-memory store (cleared on server restart). No authentication is required.</p>
        </Section>

        <Section icon={Code2} title="Technical Stack" delay={.35}>
          <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-xs">
            <div>
              <p className="font-semibold text-slate-800 mb-1">Frontend</p>
              <ul className="space-y-0.5 text-slate-500">
                <li>React 18 + TypeScript + Vite</li><li>Tailwind CSS + Framer Motion</li>
                <li>Zustand + TanStack Query</li><li>MediaPipe Tasks Vision</li><li>Recharts</li>
              </ul>
            </div>
            <div>
              <p className="font-semibold text-slate-800 mb-1">Backend / AI</p>
              <ul className="space-y-0.5 text-slate-500">
                <li>Python + FastAPI + Pydantic</li><li>scikit-learn ML pipeline</li>
                <li>LangGraph multi-agent</li><li>LangChain (optional LLM)</li><li>Rule-based fallback</li>
              </ul>
            </div>
          </div>
        </Section>

        <motion.div variants={fadeUp} initial="initial" animate="animate" transition={{ duration:.3,delay:.4 }}
          className="p-5 bg-red-50 border border-red-200 rounded-2xl">
          <div className="flex items-center gap-2.5 mb-3">
            <AlertTriangle className="w-4 h-4 text-red-500" />
            <h3 className="text-sm font-bold text-red-800">Medical Safety Disclaimer</h3>
          </div>
          <div className="text-xs text-red-700 leading-relaxed space-y-2">
            <p><span className="font-semibold">HealthTrack AI is NOT a medical diagnostic tool.</span> It is an educational prototype. Predictions have not been reviewed or approved by any medical authority.</p>
            <p><span className="font-semibold">Never use this tool</span> to make decisions about treatment or medication. For emergencies, call local emergency services immediately.</p>
            <p>Always seek advice from a qualified healthcare professional for any medical condition.</p>
          </div>
        </motion.div>

        <motion.div variants={fadeUp} initial="initial" animate="animate" transition={{ duration:.3,delay:.45 }}
          className="flex items-center justify-between px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-teal-600" />
            <span className="text-xs font-semibold text-slate-600">HealthTrack AI v2.0.0</span>
          </div>
          <span className="text-xs text-slate-400">Educational prototype</span>
        </motion.div>
      </div>
    </div>
  );
}
