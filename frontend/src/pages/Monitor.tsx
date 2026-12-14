import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Video, VideoOff, AlertTriangle, CheckCircle2, Loader2,
  Timer, Shield, TrendingUp, Camera, Info,
} from "lucide-react";
import { usePoseDetection } from "@/hooks/usePoseDetection";
import { useActivityStore } from "@/stores/activityStore";
import { usePostureStore } from "@/stores/postureStore";
import { useNotificationStore } from "@/stores/notificationStore";
import { PageHeader } from "@/components/ui/PageHeader";
import { Disclaimer } from "@/components/ui/Disclaimer";
import { cn } from "@/utils/cn";
import type { PostureLabel } from "@/types";

// ---- Posture label styling ----
const POSTURE_STYLES: Record<PostureLabel, { badge: string; dot: string; label: string }> = {
  upright:     { badge: "badge-green",  dot: "dot-green", label: "Upright" },
  sitting:     { badge: "badge-teal",   dot: "dot-green", label: "Sitting" },
  standing:    { badge: "badge-green",  dot: "dot-green", label: "Standing" },
  slouching:   { badge: "badge-amber",  dot: "dot-amber", label: "Slouching" },
  forward_lean:{ badge: "badge-amber",  dot: "dot-amber", label: "Forward Lean" },
  unknown:     { badge: "badge-slate",  dot: "dot-red",   label: "Unknown" },
};

function SessionTimer({ startTime }: { startTime: number | null }) {
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    if (!startTime) { setElapsed(0); return; }
    const id = setInterval(() => setElapsed(Math.floor((Date.now() - startTime) / 1000)), 1000);
    return () => clearInterval(id);
  }, [startTime]);
  const h = Math.floor(elapsed / 3600);
  const m = Math.floor((elapsed % 3600) / 60);
  const s = elapsed % 60;
  return <span className="font-mono text-sm font-semibold text-slate-700">
    {h > 0 ? `${h}:` : ""}{String(m).padStart(2,"0")}:{String(s).padStart(2,"0")}
  </span>;
}

export function Monitor() {
  const { videoRef, canvasRef, isRunning, postureFrame, error, fps, modelLoading, start, stop } = usePoseDetection();
  const { updateFrame, recordPostureEvent } = usePostureStore();
  const { setMonitoring, monitoringStartTime, recordSession, currentSessionType } = useActivityStore();
  const { addLocal } = useNotificationStore();

  const recordInterval = useRef<ReturnType<typeof setInterval>>();
  const alertCooldown = useRef(0);
  const [permissionGranted, setPermissionGranted] = useState<boolean | null>(null);

  // Push posture frames to store every 5s
  useEffect(() => {
    if (isRunning && postureFrame) {
      updateFrame(postureFrame);
      clearInterval(recordInterval.current);
      recordInterval.current = setInterval(async () => {
        if (postureFrame) {
          await recordPostureEvent(postureFrame);
          // In-app notification for persistent bad posture
          const isAlert = postureFrame.label === "slouching" || postureFrame.label === "forward_lean";
          if (isAlert && Date.now() - alertCooldown.current > 60_000) {
            alertCooldown.current = Date.now();
            addLocal({
              type: "posture_alert",
              title: "Posture Reminder",
              message: postureFrame.feedback,
            });
          }
        }
      }, 5000);
    }
    return () => clearInterval(recordInterval.current);
  }, [isRunning, postureFrame, updateFrame, recordPostureEvent, addLocal]);

  async function handleStart() {
    setPermissionGranted(null);
    await start();
    if (!error) {
      setPermissionGranted(true);
      setMonitoring(true);
    }
  }

  async function handleStop() {
    if (isRunning && monitoringStartTime) {
      const duration = Math.floor((Date.now() - monitoringStartTime) / 1000);
      if (duration > 10) {
        await recordSession(
          currentSessionType,
          duration,
          postureFrame?.label,
        );
      }
    }
    stop();
    setMonitoring(false);
    clearInterval(recordInterval.current);
  }

  const style = postureFrame ? POSTURE_STYLES[postureFrame.label] ?? POSTURE_STYLES.unknown : null;

  return (
    <div className="page-container">
      <PageHeader
        title="Live Monitor"
        subtitle="Real-time pose estimation and posture analysis."
        badge={
          isRunning
            ? <span className="flex items-center gap-1.5"><span className="dot-green dot-pulse" /><span className="text-xs font-semibold text-emerald-600">Live</span></span>
            : <span className="flex items-center gap-1.5"><span className="dot-red" /><span className="text-xs text-slate-400">Offline</span></span>
        }
        action={
          <div className="flex items-center gap-2">
            {isRunning
              ? <button onClick={handleStop} className="btn-danger"><VideoOff className="w-4 h-4" />Stop</button>
              : <button onClick={handleStart} disabled={modelLoading} className="btn-primary">
                  {modelLoading ? <><Loader2 className="w-4 h-4 animate-spin" />Loading model…</> : <><Camera className="w-4 h-4" />Start Camera</>}
                </button>
            }
          </div>
        }
      />

      <div className="grid lg:grid-cols-3 gap-5">
        {/* Video feed */}
        <div className="lg:col-span-2 space-y-4">
          <div className="card overflow-hidden">
            <div className="relative bg-slate-900 aspect-video flex items-center justify-center">
              <video ref={videoRef} className="absolute inset-0 w-full h-full object-cover" muted playsInline />
              <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />

              {/* Overlay when not running */}
              {!isRunning && (
                <div className="relative z-10 text-center px-6">
                  <div className="w-16 h-16 rounded-2xl bg-white/10 flex items-center justify-center mx-auto mb-4">
                    <Video className="w-8 h-8 text-white/60" />
                  </div>
                  <p className="text-white/80 font-semibold text-sm">Camera not active</p>
                  <p className="text-white/40 text-xs mt-1">Click "Start Camera" to begin monitoring</p>
                </div>
              )}

              {/* Loading overlay */}
              {modelLoading && (
                <div className="absolute inset-0 bg-slate-900/80 flex items-center justify-center z-20">
                  <div className="text-center">
                    <Loader2 className="w-8 h-8 animate-spin text-teal-400 mx-auto mb-3" />
                    <p className="text-white/80 text-sm font-medium">Loading MediaPipe model…</p>
                    <p className="text-white/40 text-xs mt-1">Requires internet for first load</p>
                  </div>
                </div>
              )}

              {/* FPS badge */}
              {isRunning && fps > 0 && (
                <div className="absolute top-3 left-3 bg-black/50 text-white/80 text-[10px] font-mono px-2 py-1 rounded-lg">
                  {fps} fps
                </div>
              )}

              {/* Posture label overlay */}
              {isRunning && postureFrame && style && (
                <div className="absolute top-3 right-3 bg-black/50 backdrop-blur-sm px-3 py-1.5 rounded-xl flex items-center gap-2">
                  <span className={cn("w-2 h-2 rounded-full", style.dot === "dot-green" ? "bg-emerald-400" : style.dot === "dot-amber" ? "bg-amber-400" : "bg-red-400")} />
                  <span className="text-white text-xs font-semibold">{style.label}</span>
                </div>
              )}
            </div>

            {/* Error bar */}
            <AnimatePresence>
              {error && (
                <motion.div initial={{ height:0,opacity:0 }} animate={{ height:"auto",opacity:1 }} exit={{ height:0,opacity:0 }}
                  className="flex items-center gap-2.5 px-4 py-3 bg-red-50 border-t border-red-200">
                  <AlertTriangle className="w-4 h-4 text-red-500 flex-shrink-0" />
                  <p className="text-sm text-red-700">{error}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Privacy notice */}
          <div className="flex items-start gap-3 p-3.5 bg-slate-50 border border-slate-200 rounded-xl">
            <Shield className="w-4 h-4 text-teal-600 flex-shrink-0 mt-0.5" />
            <p className="text-xs text-slate-500 leading-relaxed">
              <span className="font-semibold text-slate-700">Privacy:</span> All video processing happens locally in your browser.
              No video frames are stored, uploaded, or transmitted to any server.
              Posture events (label + confidence only) are sent to the backend for analytics.
            </p>
          </div>
        </div>

        {/* Right panel */}
        <div className="space-y-4">
          {/* Session info */}
          <div className="card p-5">
            <h3 className="text-sm font-bold text-slate-800 mb-4 flex items-center gap-2">
              <Timer className="w-4 h-4 text-teal-600" />Session
            </h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-500">Duration</span>
                <SessionTimer startTime={isRunning ? monitoringStartTime : null} />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-500">Status</span>
                <span className={cn("badge", isRunning ? "badge-green" : "badge-slate")}>
                  {isRunning ? "Active" : "Stopped"}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-500">Frame rate</span>
                <span className="text-xs font-semibold text-slate-700">{isRunning ? `~${fps} fps` : "—"}</span>
              </div>
            </div>
          </div>

          {/* Live posture panel */}
          <div className="card p-5">
            <h3 className="text-sm font-bold text-slate-800 mb-4 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-teal-600" />Posture Analysis
            </h3>
            {!isRunning ? (
              <div className="text-center py-6">
                <Camera className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <p className="text-xs text-slate-400">Start camera to see live posture</p>
              </div>
            ) : postureFrame ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-500">Detected posture</span>
                  {style && <span className={cn("badge", style.badge)}>{style.label}</span>}
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-500">Confidence</span>
                  <span className="text-xs font-semibold text-slate-700">
                    {Math.round(postureFrame.confidence * 100)}%
                  </span>
                </div>
                {/* Confidence bar */}
                <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                  <motion.div animate={{ width:`${postureFrame.confidence*100}%` }} transition={{ duration:.4 }}
                    className={cn("h-full rounded-full",
                      postureFrame.confidence > 0.75 ? "bg-teal-500" :
                      postureFrame.confidence > 0.5  ? "bg-amber-400" : "bg-slate-300")} />
                </div>
                <div className={cn("flex items-start gap-2 p-3 rounded-xl mt-2",
                  postureFrame.label === "upright" || postureFrame.label === "standing"
                    ? "bg-emerald-50 border border-emerald-100"
                    : postureFrame.label === "slouching" || postureFrame.label === "forward_lean"
                    ? "bg-amber-50 border border-amber-100"
                    : "bg-slate-50 border border-slate-100")}>
                  {postureFrame.label === "upright" || postureFrame.label === "standing"
                    ? <CheckCircle2 className="w-4 h-4 text-emerald-500 flex-shrink-0 mt-0.5" />
                    : <AlertTriangle className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
                  }
                  <p className="text-xs leading-relaxed text-slate-700">{postureFrame.feedback}</p>
                </div>
              </div>
            ) : (
              <div className="text-center py-4">
                <Loader2 className="w-5 h-5 animate-spin text-teal-500 mx-auto mb-2" />
                <p className="text-xs text-slate-400">Detecting…</p>
              </div>
            )}
          </div>

          {/* Tips */}
          <div className="card p-5">
            <h3 className="text-sm font-bold text-slate-800 mb-3 flex items-center gap-2">
              <Info className="w-4 h-4 text-teal-600" />Tips
            </h3>
            <ul className="space-y-2 text-xs text-slate-500">
              {[
                "Sit about 50–80 cm from camera",
                "Ensure your upper body is fully visible",
                "Use in a well-lit room",
                "Posture is classified every 5 seconds",
                "Alerts fire at most once per minute",
              ].map(t => (
                <li key={t} className="flex items-start gap-1.5">
                  <span className="text-teal-500 mt-0.5">•</span>{t}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <div className="mt-5">
        <Disclaimer text="Posture classification is based on computer vision estimates and is not a medical assessment. Results may vary based on camera angle, lighting, and body position. This tool is for general wellness awareness only." />
      </div>
    </div>
  );
}
