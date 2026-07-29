"use client";

import { useEffect, useRef } from "react";
import type { AvatarState } from "@/types";

interface WaveformAvatarProps {
  state: AvatarState;
  /** 0-1 volume level, typically driven by the mic or speech synthesis. */
  volume?: number;
}

const STATE_COLORS: Record<AvatarState, string> = {
  idle: "#58a6ff",
  listening: "#7ee787",
  thinking: "#d2a8ff",
  speaking: "#58a6ff",
};

/**
 * A circular audio waveform avatar drawn on a <canvas>. Pulses with
 * volume when speaking/listening, and gently "breathes" when idle.
 */
export default function WaveformAvatar({
  state,
  volume = 0,
}: WaveformAvatarProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const frameRef = useRef<number | null>(null);
  const timeRef = useRef(0);
  const stateRef = useRef(state);
  const volumeRef = useRef(volume);

  // Keep the animation-loop refs in sync with the latest props without
  // re-running the (expensive) canvas setup effect below.
  useEffect(() => {
    stateRef.current = state;
    volumeRef.current = volume;
  }, [state, volume]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;
    const size = 320;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.scale(dpr, dpr);

    const barCount = 64;
    const center = size / 2;
    const baseRadius = 70;

    const render = () => {
      timeRef.current += 0.02;
      const t = timeRef.current;
      const currentState = stateRef.current;
      const vol = volumeRef.current;
      const color = STATE_COLORS[currentState];

      ctx.clearRect(0, 0, size, size);

      // Idle breathing pulse (subtle scale oscillation).
      const breathe = currentState === "idle" ? Math.sin(t * 1.2) * 4 : 0;

      // Amplitude driven by state: speaking/listening react to volume,
      // thinking has a rhythmic synthetic pulse, idle is calm.
      let amplitude = 6 + breathe;
      if (currentState === "speaking" || currentState === "listening") {
        amplitude = 8 + vol * 60;
      } else if (currentState === "thinking") {
        amplitude = 14 + Math.sin(t * 4) * 8;
      }

      // Glow behind the circle.
      const glow = ctx.createRadialGradient(
        center,
        center,
        baseRadius * 0.4,
        center,
        center,
        baseRadius + amplitude + 40
      );
      glow.addColorStop(0, `${color}55`);
      glow.addColorStop(1, `${color}00`);
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(center, center, baseRadius + amplitude + 40, 0, Math.PI * 2);
      ctx.fill();

      // Waveform bars around the circle.
      for (let i = 0; i < barCount; i++) {
        const angle = (i / barCount) * Math.PI * 2;
        const wobble =
          Math.sin(t * 3 + i * 0.5) * (amplitude * 0.5) +
          Math.sin(t * 1.5 + i) * (amplitude * 0.3);
        const barLength = amplitude + wobble + 12;

        const x1 = center + Math.cos(angle) * baseRadius;
        const y1 = center + Math.sin(angle) * baseRadius;
        const x2 = center + Math.cos(angle) * (baseRadius + barLength);
        const y2 = center + Math.sin(angle) * (baseRadius + barLength);

        ctx.strokeStyle = color;
        ctx.lineWidth = 3;
        ctx.lineCap = "round";
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // Inner core circle.
      ctx.beginPath();
      ctx.fillStyle = `${color}33`;
      ctx.arc(center, center, baseRadius - 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.stroke();

      frameRef.current = requestAnimationFrame(render);
    };

    render();
    return () => {
      if (frameRef.current) cancelAnimationFrame(frameRef.current);
    };
  }, []);

  return (
    <div className="flex items-center justify-center w-full h-full">
      <canvas
        ref={canvasRef}
        style={{ width: 320, height: 320 }}
        aria-label={`Waveform avatar, state: ${state}`}
        role="img"
      />
    </div>
  );
}
