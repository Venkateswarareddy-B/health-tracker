/**
 * usePoseDetection — real-time MediaPipe Pose Landmarker hook.
 *
 * Uses @mediapipe/tasks-vision PoseLandmarker running in the browser.
 * Processes frames via requestAnimationFrame — no raw video is stored or uploaded.
 *
 * Returns:
 *   videoRef   — attach to <video> element
 *   canvasRef  — attach to <canvas> overlay for skeleton drawing
 *   isRunning  — whether detection loop is active
 *   start()    — request camera + start loop
 *   stop()     — stop loop + release camera tracks
 *   postureFrame — latest classified PostureFrame
 *   error      — camera/model error string
 *   fps        — approximate frames per second
 */

import { useCallback, useEffect, useRef, useState } from "react";
import type { PostureFrame, PostureLabel, PoseLandmark } from "@/types";

// ---------------------------------------------------------------------------
// Landmark indices (MediaPipe Pose)
// ---------------------------------------------------------------------------
const LM = {
  NOSE: 0, LEFT_EYE: 2, RIGHT_EYE: 5,
  LEFT_SHOULDER: 11, RIGHT_SHOULDER: 12,
  LEFT_EAR: 7, RIGHT_EAR: 8,
  LEFT_HIP: 23, RIGHT_HIP: 24,
  LEFT_KNEE: 25, RIGHT_KNEE: 26,
  LEFT_ANKLE: 27, RIGHT_ANKLE: 28,
};

// Skeleton connections to draw
const CONNECTIONS: [number, number][] = [
  [LM.LEFT_SHOULDER, LM.RIGHT_SHOULDER],
  [LM.LEFT_SHOULDER, LM.LEFT_HIP],
  [LM.RIGHT_SHOULDER, LM.RIGHT_HIP],
  [LM.LEFT_HIP, LM.RIGHT_HIP],
  [LM.LEFT_HIP, LM.LEFT_KNEE],
  [LM.RIGHT_HIP, LM.RIGHT_KNEE],
  [LM.LEFT_KNEE, LM.LEFT_ANKLE],
  [LM.RIGHT_KNEE, LM.RIGHT_ANKLE],
  [LM.NOSE, LM.LEFT_EYE],
  [LM.NOSE, LM.RIGHT_EYE],
  [LM.LEFT_EAR, LM.LEFT_SHOULDER],
  [LM.RIGHT_EAR, LM.RIGHT_SHOULDER],
];

// ---------------------------------------------------------------------------
// Geometry helpers
// ---------------------------------------------------------------------------
function angle(a: PoseLandmark, b: PoseLandmark, c: PoseLandmark): number {
  const ba = { x: a.x - b.x, y: a.y - b.y };
  const bc = { x: c.x - b.x, y: c.y - b.y };
  const dot = ba.x * bc.x + ba.y * bc.y;
  const mag = Math.sqrt(ba.x ** 2 + ba.y ** 2) * Math.sqrt(bc.x ** 2 + bc.y ** 2);
  if (mag === 0) return 0;
  return (Math.acos(Math.min(1, Math.max(-1, dot / mag))) * 180) / Math.PI;
}

function midpoint(a: PoseLandmark, b: PoseLandmark): PoseLandmark {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2 };
}

// ---------------------------------------------------------------------------
// Posture classification
// ---------------------------------------------------------------------------
function classifyPosture(lms: PoseLandmark[]): { label: PostureLabel; confidence: number; feedback: string } {
  if (lms.length < 29) return { label: "unknown", confidence: 0, feedback: "Landmarks not visible" };

  const lShoulder = lms[LM.LEFT_SHOULDER];
  const rShoulder = lms[LM.RIGHT_SHOULDER];
  const lHip      = lms[LM.LEFT_HIP];
  const rHip      = lms[LM.RIGHT_HIP];
  const lKnee     = lms[LM.LEFT_KNEE];
  const rKnee     = lms[LM.RIGHT_KNEE];
  const lAnkle    = lms[LM.LEFT_ANKLE];
  const rAnkle    = lms[LM.RIGHT_ANKLE];
  const nose      = lms[LM.NOSE];

  // Visibility check
  const keyVis = [lShoulder, rShoulder, lHip, rHip]
    .map(l => l.visibility ?? 0)
    .every(v => v > 0.4);
  if (!keyVis) return { label: "unknown", confidence: 0.2, feedback: "Move into camera view" };

  const shoulderMid = midpoint(lShoulder, rShoulder);
  const hipMid      = midpoint(lHip, rHip);
  const kneeMid     = midpoint(lKnee, rKnee);

  // Torso angle (vertical = 90°)
  const torsoAngle = angle(
    { x: shoulderMid.x, y: shoulderMid.y - 0.1, z: 0 },
    shoulderMid,
    hipMid,
  );

  // Hip-knee angle (sitting ~90°, standing >150°)
  const hipKneeAngle = angle(hipMid, kneeMid, { x: kneeMid.x, y: kneeMid.y + 0.1, z: 0 });

  // Forward lean: nose far ahead of shoulders on X axis
  const forwardLean = nose.x - shoulderMid.x;

  // Shoulder vs hip y-delta (slouch = shoulders drop toward hips)
  const shoulderHipDelta = hipMid.y - shoulderMid.y;

  // --- Classify ---
  // Standing: low hip-knee angle difference from vertical, shoulders well above hips
  if ((lAnkle.visibility ?? 0) > 0.5 && hipKneeAngle > 150 && shoulderHipDelta > 0.25) {
    if (Math.abs(forwardLean) < 0.07) {
      return { label: "standing", confidence: 0.88, feedback: "Great — you're standing upright!" };
    }
    return { label: "forward_lean", confidence: 0.75, feedback: "Try straightening up while standing." };
  }

  // Sitting variants
  if (torsoAngle > 70) {
    // Roughly upright while sitting
    if (forwardLean < 0.06 && torsoAngle > 80) {
      return { label: "upright", confidence: 0.9, feedback: "Excellent posture! Keep it up." };
    }
    if (forwardLean > 0.1) {
      return { label: "forward_lean", confidence: 0.82, feedback: "Lean back — you're craning forward." };
    }
    if (shoulderHipDelta < 0.18) {
      return { label: "slouching", confidence: 0.78, feedback: "Straighten your back and open your chest." };
    }
    return { label: "sitting", confidence: 0.80, feedback: "Good sitting posture. Take a break soon!" };
  }

  if (torsoAngle < 50) {
    return { label: "slouching", confidence: 0.85, feedback: "You're slouching — sit up straight." };
  }

  return { label: "sitting", confidence: 0.70, feedback: "Adjust your screen to eye level." };
}

// ---------------------------------------------------------------------------
// Canvas drawing
// ---------------------------------------------------------------------------
function drawSkeleton(
  ctx: CanvasRenderingContext2D,
  lms: PoseLandmark[],
  w: number,
  h: number,
  postureLabel: PostureLabel,
) {
  const colorMap: Record<PostureLabel, string> = {
    upright:      "#0f766e",
    sitting:      "#06b6d4",
    standing:     "#10b981",
    slouching:    "#f59e0b",
    forward_lean: "#ef4444",
    unknown:      "#94a3b8",
  };
  const color = colorMap[postureLabel] ?? "#94a3b8";

  ctx.clearRect(0, 0, w, h);

  // Connections
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;
  ctx.lineCap = "round";
  for (const [i, j] of CONNECTIONS) {
    const a = lms[i]; const b = lms[j];
    if (!a || !b || (a.visibility ?? 1) < 0.3 || (b.visibility ?? 1) < 0.3) continue;
    ctx.beginPath();
    ctx.moveTo(a.x * w, a.y * h);
    ctx.lineTo(b.x * w, b.y * h);
    ctx.stroke();
  }

  // Landmarks
  for (let i = 0; i < lms.length; i++) {
    const lm = lms[i];
    if ((lm.visibility ?? 1) < 0.3) continue;
    ctx.beginPath();
    ctx.arc(lm.x * w, lm.y * h, 4, 0, Math.PI * 2);
    ctx.fillStyle = "#fff";
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

// ---------------------------------------------------------------------------
// Hook
// ---------------------------------------------------------------------------
export function usePoseDetection() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);
  const detectorRef = useRef<any>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const lastFrameTime = useRef(0);
  const fpsCounter = useRef(0);
  const fpsTimer = useRef(0);

  const [isRunning, setIsRunning] = useState(false);
  const [postureFrame, setPostureFrame] = useState<PostureFrame | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fps, setFps] = useState(0);
  const [modelLoading, setModelLoading] = useState(false);

  // ----------------------------------------------------------------
  // Load MediaPipe Pose Landmarker
  // ----------------------------------------------------------------
  const loadModel = useCallback(async () => {
    if (detectorRef.current) return true;
    setModelLoading(true);
    try {
      const { PoseLandmarker, FilesetResolver } = await import("@mediapipe/tasks-vision");
      const vision = await FilesetResolver.forVisionTasks(
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision/wasm"
      );
      detectorRef.current = await PoseLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath:
            "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task",
          delegate: "GPU",
        },
        runningMode: "VIDEO",
        numPoses: 1,
        minPoseDetectionConfidence: 0.5,
        minPosePresenceConfidence: 0.5,
        minTrackingConfidence: 0.5,
      });
      setModelLoading(false);
      return true;
    } catch (err) {
      setModelLoading(false);
      setError("MediaPipe model failed to load. Check your internet connection.");
      return false;
    }
  }, []);

  // ----------------------------------------------------------------
  // Detection loop
  // ----------------------------------------------------------------
  const detect = useCallback(() => {
    const video  = videoRef.current;
    const canvas = canvasRef.current;
    const model  = detectorRef.current;

    if (!video || !canvas || !model || video.readyState < 2) {
      rafRef.current = requestAnimationFrame(detect);
      return;
    }

    const now = performance.now();
    if (now - lastFrameTime.current < 50) {           // throttle to ~20 fps
      rafRef.current = requestAnimationFrame(detect);
      return;
    }
    lastFrameTime.current = now;

    const ctx = canvas.getContext("2d");
    if (!ctx) { rafRef.current = requestAnimationFrame(detect); return; }

    // Sync canvas size with video
    canvas.width  = video.videoWidth;
    canvas.height = video.videoHeight;

    try {
      const result = model.detectForVideo(video, now);
      if (result.landmarks?.length > 0) {
        const rawLms: PoseLandmark[] = result.landmarks[0].map((l: any) => ({
          x: l.x, y: l.y, z: l.z, visibility: l.visibility,
        }));
        const { label, confidence, feedback } = classifyPosture(rawLms);
        const frame: PostureFrame = { label, confidence, feedback, landmarks: rawLms, timestamp: now };
        setPostureFrame(frame);
        drawSkeleton(ctx, rawLms, canvas.width, canvas.height, label);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        setPostureFrame(f => f ? { ...f, label:"unknown", confidence:0, feedback:"No person detected" } : null);
      }
    } catch { /* frame skip on error */ }

    // FPS counter
    fpsCounter.current++;
    if (now - fpsTimer.current >= 1000) {
      setFps(fpsCounter.current);
      fpsCounter.current = 0;
      fpsTimer.current = now;
    }

    rafRef.current = requestAnimationFrame(detect);
  }, []);

  // ----------------------------------------------------------------
  // Start
  // ----------------------------------------------------------------
  const start = useCallback(async () => {
    setError(null);
    const loaded = await loadModel();
    if (!loaded) return;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: "user" },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.onloadedmetadata = () => videoRef.current?.play();
      }
      setIsRunning(true);
      fpsTimer.current = performance.now();
      rafRef.current = requestAnimationFrame(detect);
    } catch (err: any) {
      if (err.name === "NotAllowedError") setError("Camera permission denied. Please allow camera access.");
      else if (err.name === "NotFoundError") setError("No camera found on this device.");
      else setError(`Camera error: ${err.message}`);
    }
  }, [loadModel, detect]);

  // ----------------------------------------------------------------
  // Stop
  // ----------------------------------------------------------------
  const stop = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    streamRef.current?.getTracks().forEach(t => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    if (canvasRef.current) {
      const ctx = canvasRef.current.getContext("2d");
      ctx?.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    }
    setIsRunning(false);
    setPostureFrame(null);
    setFps(0);
  }, []);

  // Cleanup on unmount
  useEffect(() => () => { cancelAnimationFrame(rafRef.current); streamRef.current?.getTracks().forEach(t => t.stop()); }, []);

  return { videoRef, canvasRef, isRunning, postureFrame, error, fps, modelLoading, start, stop };
}
