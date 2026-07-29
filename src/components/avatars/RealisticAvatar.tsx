"use client";

import { useEffect, useRef } from "react";
import type { AvatarState } from "@/types";

interface RealisticAvatarProps {
  state: AvatarState;
  volume?: number;
  /**
   * Live Web Audio analyser attached to the current TTS/audio output.
   * When provided, the mouth shape is driven by real amplitude/frequency
   * data. When absent (e.g. the browser's built-in speechSynthesis, which
   * cannot be routed through a Web Audio graph), a natural-looking
   * simulated mouth movement is used instead while `state === "speaking"`.
   */
  audioAnalyser?: AnalyserNode | null;
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function clamp(v: number, min: number, max: number) {
  return Math.min(max, Math.max(min, v));
}

/** Smooth pseudo-random noise built from a handful of sine waves. */
function noise(t: number, seed: number) {
  return (
    Math.sin(t * 1.7 + seed) * 0.5 +
    Math.sin(t * 3.1 + seed * 2.3) * 0.3 +
    Math.sin(t * 5.9 + seed * 0.7) * 0.2
  );
}

/**
 * A self-hosted, canvas-drawn photorealistic-style avatar. No external
 * images are used — the face (skin, eyes, nose, lips) is entirely
 * generated with layered gradients and shapes. The mouth is animated in
 * real time either from a live `AnalyserNode` (true audio-driven lip
 * sync) or, when unavailable, from a smoothed simulated envelope.
 */
export default function RealisticAvatar({
  state,
  volume = 0,
  audioAnalyser = null,
}: RealisticAvatarProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const frameRef = useRef<number | null>(null);
  const stateRef = useRef(state);
  const volumeRef = useRef(volume);
  const analyserRef = useRef<AnalyserNode | null>(audioAnalyser ?? null);

  // Smoothed animation state, persisted across frames.
  const mouthOpenRef = useRef(0); // 0 (closed) - 1 (fully open)
  const mouthWideRef = useRef(0); // 0 (neutral) - 1 (wide/vowel)
  const blinkStartRef = useRef<number>(-Infinity);
  const eyeTargetRef = useRef({ x: 0, y: 0 });
  const eyeCurrentRef = useRef({ x: 0, y: 0 });
  const breatheRef = useRef(0);

  useEffect(() => {
    stateRef.current = state;
    volumeRef.current = volume;
  }, [state, volume]);

  useEffect(() => {
    analyserRef.current = audioAnalyser ?? null;
  }, [audioAnalyser]);

  // Periodic blinking, independent of the render loop.
  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout>;
    let cancelled = false;
    const scheduleBlink = () => {
      const delay = 3000 + Math.random() * 3000;
      timeout = setTimeout(() => {
        if (cancelled) return;
        blinkStartRef.current = performance.now();
        scheduleBlink();
      }, delay);
    };
    scheduleBlink();
    return () => {
      cancelled = true;
      clearTimeout(timeout);
    };
  }, []);

  // Subtle random eye-target changes (gaze drift).
  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout>;
    let cancelled = false;
    const scheduleLook = () => {
      const delay = 1500 + Math.random() * 2500;
      timeout = setTimeout(() => {
        if (cancelled) return;
        eyeTargetRef.current = {
          x: (Math.random() - 0.5) * 6,
          y: (Math.random() - 0.5) * 4,
        };
        scheduleLook();
      }, delay);
    };
    scheduleLook();
    return () => {
      cancelled = true;
      clearTimeout(timeout);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const size = 320;
    const dpr = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.scale(dpr, dpr);

    const cx = size / 2;
    const cy = size / 2 + 6;

    const freqData = new Uint8Array(256);
    const timeData = new Uint8Array(256);

    const render = (now: number) => {
      const currentState = stateRef.current;
      const vol = volumeRef.current;
      const t = now / 1000;

      // ---- Derive mouth targets (audio-driven or simulated) ----
      let targetOpen = 0;
      let targetWide = 0.15;

      if (currentState === "speaking") {
        const analyser = analyserRef.current;
        if (analyser) {
          analyser.fftSize = 512;
          analyser.getByteFrequencyData(freqData);
          analyser.getByteTimeDomainData(timeData);

          const bins = analyser.frequencyBinCount;
          // RMS amplitude from time-domain data drives openness.
          let sumSquares = 0;
          for (let i = 0; i < bins; i++) {
            const centered = (timeData[i] - 128) / 128;
            sumSquares += centered * centered;
          }
          const rms = Math.sqrt(sumSquares / bins);
          targetOpen = clamp(rms * 3.2, 0, 1);

          // Compare low vs high frequency energy to approximate vowel
          // (wide, low-frequency dominant) vs consonant (narrow) shapes.
          const lowEnd = Math.max(1, Math.floor(bins * 0.15));
          const highStart = Math.floor(bins * 0.4);
          let low = 0;
          let high = 0;
          for (let i = 0; i < lowEnd; i++) low += freqData[i];
          for (let i = highStart; i < bins; i++) high += freqData[i];
          low /= lowEnd;
          high /= Math.max(1, bins - highStart);
          const ratio = low / Math.max(1, low + high);
          targetWide = clamp(ratio * 1.1, 0.1, 1);
        } else {
          // No analyser available (e.g. built-in speechSynthesis output
          // cannot be captured as a Web Audio stream) — synthesize a
          // natural-looking talking envelope instead.
          const envelope =
            0.5 +
            0.5 * Math.sin(t * 9) * Math.sin(t * 2.3 + 1) +
            noise(t, 4.2) * 0.25;
          targetOpen = clamp(0.15 + Math.abs(envelope) * (0.55 + vol * 0.4), 0, 1);
          targetWide = clamp(0.3 + noise(t, 9.1) * 0.5, 0.1, 1);
        }
      } else if (currentState === "thinking") {
        targetOpen = 0.06 + Math.max(0, Math.sin(t * 1.5)) * 0.04;
        targetWide = 0.05;
      } else if (currentState === "listening") {
        targetOpen = 0.05;
        targetWide = 0.35;
      } else {
        targetOpen = 0.02;
        targetWide = 0.15;
      }

      mouthOpenRef.current = lerp(mouthOpenRef.current, targetOpen, 0.35);
      mouthWideRef.current = lerp(mouthWideRef.current, targetWide, 0.15);

      // ---- Breathing / idle micro-movement ----
      breatheRef.current = Math.sin(t * (currentState === "idle" ? 0.9 : 1.6));
      const breatheScale =
        1 + breatheRef.current * (currentState === "idle" ? 0.012 : 0.006);

      // ---- Blink progress (triangular pulse, ~160ms) ----
      const blinkElapsed = now - blinkStartRef.current;
      const blinkDuration = 160;
      let blinkAmount = 0;
      if (blinkElapsed >= 0 && blinkElapsed <= blinkDuration) {
        const p = blinkElapsed / blinkDuration;
        blinkAmount = p < 0.5 ? p * 2 : (1 - p) * 2;
      }
      // Listening/thinking widen or narrow the resting eye height slightly.
      const eyeOpenBase =
        currentState === "listening"
          ? 1.15
          : currentState === "thinking"
          ? 0.75
          : 1;

      // ---- Eye gaze smoothing ----
      eyeCurrentRef.current.x = lerp(
        eyeCurrentRef.current.x,
        currentState === "thinking" ? -5 : eyeTargetRef.current.x,
        0.06
      );
      eyeCurrentRef.current.y = lerp(
        eyeCurrentRef.current.y,
        currentState === "thinking" ? -4 : eyeTargetRef.current.y,
        0.06
      );

      // =========================================================
      // Draw
      // =========================================================
      ctx.clearRect(0, 0, size, size);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(breatheScale, breatheScale);
      ctx.translate(-cx, -cy);

      // Ambient state-colored glow behind the head.
      const stateColor =
        currentState === "listening"
          ? "125,231,135"
          : currentState === "thinking"
          ? "210,168,255"
          : currentState === "speaking"
          ? "88,166,255"
          : "210,168,255";
      const glow = ctx.createRadialGradient(cx, cy, 70, cx, cy, 160);
      glow.addColorStop(0, `rgba(${stateColor},0.18)`);
      glow.addColorStop(1, `rgba(${stateColor},0)`);
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, 160, 0, Math.PI * 2);
      ctx.fill();

      // ---- Neck / shoulders ----
      ctx.fillStyle = "#c99a76";
      ctx.beginPath();
      ctx.moveTo(cx - 34, cy + 96);
      ctx.quadraticCurveTo(cx, cy + 78, cx + 34, cy + 96);
      ctx.lineTo(cx + 60, cy + 150);
      ctx.lineTo(cx - 60, cy + 150);
      ctx.closePath();
      ctx.fill();

      // ---- Head shape ----
      const headGradient = ctx.createRadialGradient(
        cx - 20,
        cy - 40,
        10,
        cx,
        cy,
        110
      );
      headGradient.addColorStop(0, "#f0c8a0");
      headGradient.addColorStop(0.55, "#e0ab7f");
      headGradient.addColorStop(1, "#b98a63");
      ctx.fillStyle = headGradient;
      ctx.beginPath();
      ctx.moveTo(cx - 70, cy - 20);
      ctx.bezierCurveTo(cx - 74, cy - 70, cx - 40, cy - 108, cx, cy - 108);
      ctx.bezierCurveTo(cx + 40, cy - 108, cx + 74, cy - 70, cx + 70, cy - 20);
      ctx.bezierCurveTo(cx + 72, cy + 30, cx + 48, cy + 78, cx, cy + 82);
      ctx.bezierCurveTo(cx - 48, cy + 78, cx - 72, cy + 30, cx - 70, cy - 20);
      ctx.closePath();
      ctx.fill();

      // Soft side shading for depth.
      const shade = ctx.createLinearGradient(cx - 70, cy, cx + 70, cy);
      shade.addColorStop(0, "rgba(90,50,30,0.22)");
      shade.addColorStop(0.5, "rgba(90,50,30,0)");
      shade.addColorStop(1, "rgba(90,50,30,0.16)");
      ctx.fillStyle = shade;
      ctx.fill();

      // Hair.
      ctx.fillStyle = "#2b2018";
      ctx.beginPath();
      ctx.moveTo(cx - 72, cy - 18);
      ctx.bezierCurveTo(cx - 82, cy - 78, cx - 40, cy - 118, cx, cy - 118);
      ctx.bezierCurveTo(cx + 40, cy - 118, cx + 82, cy - 78, cx + 72, cy - 18);
      ctx.bezierCurveTo(cx + 60, cy - 55, cx + 40, cy - 78, cx, cy - 80);
      ctx.bezierCurveTo(cx - 40, cy - 78, cx - 60, cy - 55, cx - 72, cy - 18);
      ctx.closePath();
      ctx.fill();

      // ---- Eyebrows (state reactive) ----
      const browLift =
        currentState === "listening" ? -4 : currentState === "thinking" ? -2 : 0;
      ctx.strokeStyle = "#2b2018";
      ctx.lineCap = "round";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx - 40, cy - 32 + browLift);
      ctx.quadraticCurveTo(cx - 26, cy - 38 + browLift, cx - 12, cy - 33 + browLift);
      ctx.moveTo(cx + 12, cy - 33 + browLift);
      ctx.quadraticCurveTo(cx + 26, cy - 38 + browLift, cx + 40, cy - 32 + browLift);
      ctx.stroke();

      // ---- Eyes ----
      const eyeY = cy - 15;
      const eyeSpacing = 26;
      const eyeW = 15;
      const eyeH = 10 * eyeOpenBase * (1 - blinkAmount);

      for (const side of [-1, 1]) {
        const ex = cx + side * eyeSpacing;
        // Eye white.
        ctx.fillStyle = "#fbf6ee";
        ctx.beginPath();
        ctx.ellipse(ex, eyeY, eyeW, Math.max(0.6, eyeH), 0, 0, Math.PI * 2);
        ctx.fill();

        if (eyeH > 1.5) {
          // Iris + pupil, offset by gaze.
          const gx = ex + eyeCurrentRef.current.x * 0.6;
          const gy = eyeY + eyeCurrentRef.current.y * 0.5;
          const irisR = Math.min(6.4, eyeW * 0.5);
          const iris = ctx.createRadialGradient(gx, gy, 0.5, gx, gy, irisR);
          iris.addColorStop(0, "#6b4a2e");
          iris.addColorStop(1, "#3a2717");
          ctx.fillStyle = iris;
          ctx.beginPath();
          ctx.ellipse(
            gx,
            gy,
            irisR,
            Math.min(irisR, Math.max(0.6, eyeH) * 0.9),
            0,
            0,
            Math.PI * 2
          );
          ctx.fill();
          ctx.fillStyle = "#0d0906";
          ctx.beginPath();
          ctx.arc(gx, gy, irisR * 0.42, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "rgba(255,255,255,0.85)";
          ctx.beginPath();
          ctx.arc(gx - irisR * 0.3, gy - irisR * 0.3, irisR * 0.18, 0, Math.PI * 2);
          ctx.fill();
        }

        // Upper eyelid (draws over the eye, animated by blink/eyeH).
        ctx.fillStyle = "#e0ab7f";
        ctx.beginPath();
        ctx.ellipse(
          ex,
          eyeY - 10 + eyeH,
          eyeW + 1,
          10,
          0,
          Math.PI,
          Math.PI * 2
        );
        ctx.fill();

        // Eyeliner line.
        ctx.strokeStyle = "rgba(43,32,24,0.55)";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(ex, eyeY, eyeW, Math.max(0.6, eyeH), 0, 0, Math.PI, false);
        ctx.stroke();
      }

      // ---- Nose ----
      ctx.strokeStyle = "rgba(120,75,45,0.45)";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(cx - 3, cy - 10);
      ctx.quadraticCurveTo(cx - 8, cy + 8, cx - 6, cy + 16);
      ctx.quadraticCurveTo(cx, cy + 20, cx + 6, cy + 16);
      ctx.stroke();
      ctx.fillStyle = "rgba(120,75,45,0.18)";
      ctx.beginPath();
      ctx.ellipse(cx - 5, cy + 17, 2.4, 1.6, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 5, cy + 17, 2.4, 1.6, 0, 0, Math.PI * 2);
      ctx.fill();

      // ---- Cheeks (subtle blush, adds warmth) ----
      const blush = ctx.createRadialGradient(0, 0, 0, 0, 0, 16);
      blush.addColorStop(0, "rgba(220,110,100,0.18)");
      blush.addColorStop(1, "rgba(220,110,100,0)");
      ctx.fillStyle = blush;
      ctx.save();
      ctx.translate(cx - 42, cy + 20);
      ctx.beginPath();
      ctx.arc(0, 0, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.save();
      ctx.translate(cx + 42, cy + 20);
      ctx.beginPath();
      ctx.arc(0, 0, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // ---- Mouth ----
      const open = mouthOpenRef.current;
      const wide = mouthWideRef.current;
      const mouthY = cy + 42;
      const mouthWidth = 26 + wide * 10;
      const mouthOpenPx = 2 + open * 22;
      const smile =
        currentState === "listening" ? 3 : currentState === "idle" ? 1.5 : 0;

      ctx.save();
      ctx.translate(cx, mouthY);

      // Inner mouth (dark cavity) when open.
      if (open > 0.05) {
        ctx.fillStyle = "#3d1414";
        ctx.beginPath();
        ctx.ellipse(0, 0, mouthWidth * 0.86, mouthOpenPx * 0.5, 0, 0, Math.PI * 2);
        ctx.fill();
        // Teeth hint.
        ctx.fillStyle = "rgba(255,250,240,0.85)";
        ctx.beginPath();
        ctx.ellipse(
          0,
          -mouthOpenPx * 0.22,
          mouthWidth * 0.7,
          Math.max(1, mouthOpenPx * 0.16),
          0,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }

      // Lips (upper + lower), curved for a subtle smile/neutral based on state.
      ctx.strokeStyle = "#a8524a";
      ctx.lineWidth = 3.2;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-mouthWidth * 0.5, -mouthOpenPx * 0.1);
      ctx.quadraticCurveTo(
        0,
        -mouthOpenPx * 0.45 - smile,
        mouthWidth * 0.5,
        -mouthOpenPx * 0.1
      );
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-mouthWidth * 0.5, mouthOpenPx * 0.15);
      ctx.quadraticCurveTo(
        0,
        mouthOpenPx * 0.6 + smile * 0.6,
        mouthWidth * 0.5,
        mouthOpenPx * 0.15
      );
      ctx.stroke();

      ctx.restore();

      // ---- Top highlight for a subtle "photorealistic" sheen ----
      const sheen = ctx.createRadialGradient(
        cx - 30,
        cy - 70,
        4,
        cx - 30,
        cy - 70,
        60
      );
      sheen.addColorStop(0, "rgba(255,255,255,0.16)");
      sheen.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = sheen;
      ctx.beginPath();
      ctx.arc(cx - 30, cy - 70, 60, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();

      frameRef.current = requestAnimationFrame(render);
    };

    frameRef.current = requestAnimationFrame(render);

    return () => {
      if (frameRef.current) cancelAnimationFrame(frameRef.current);
    };
  }, []);

  return (
    <div
      className="relative flex items-center justify-center w-full h-full"
      role="img"
      aria-label={`Realistic avatar, state: ${state}`}
    >
      <canvas ref={canvasRef} style={{ width: 320, height: 320 }} />
    </div>
  );
}
