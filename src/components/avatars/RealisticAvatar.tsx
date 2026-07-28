"use client";

import { useEffect, useRef } from "react";
import type { AvatarState } from "@/types";

interface RealisticAvatarProps {
  state: AvatarState;
  volume?: number;
}

interface Particle {
  angle: number;
  radius: number;
  speed: number;
  size: number;
}

/**
 * Placeholder for a future realistic, video-generated talking head.
 * Displays a static AI face with a glow and particle effects that react
 * to speaking state. Clearly labeled as "Coming Soon".
 */
export default function RealisticAvatar({
  state,
  volume = 0,
}: RealisticAvatarProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<Particle[]>([]);
  const frameRef = useRef<number | null>(null);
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

    const size = 320;
    const dpr = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.scale(dpr, dpr);

    particlesRef.current = Array.from({ length: 36 }, () => ({
      angle: Math.random() * Math.PI * 2,
      radius: 100 + Math.random() * 40,
      speed: 0.2 + Math.random() * 0.6,
      size: 1.5 + Math.random() * 2.5,
    }));

    const center = size / 2;

    const render = () => {
      const currentState = stateRef.current;
      const vol = volumeRef.current;
      ctx.clearRect(0, 0, size, size);

      const active = currentState === "speaking" || currentState === "thinking";
      const intensity = currentState === "speaking" ? 0.4 + vol * 0.6 : 0.5;

      // Ambient glow.
      const glow = ctx.createRadialGradient(
        center,
        center,
        60,
        center,
        center,
        150
      );
      glow.addColorStop(0, "rgba(210,168,255,0.25)");
      glow.addColorStop(1, "rgba(210,168,255,0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(center, center, 150, 0, Math.PI * 2);
      ctx.fill();

      // Face silhouette placeholder (gradient circle standing in for a
      // photo/video of a face until real video generation is wired up).
      const faceGradient = ctx.createRadialGradient(
        center,
        center - 10,
        10,
        center,
        center,
        95
      );
      faceGradient.addColorStop(0, "#2d3542");
      faceGradient.addColorStop(1, "#0d1117");
      ctx.fillStyle = faceGradient;
      ctx.beginPath();
      ctx.arc(center, center, 90, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(210,168,255,0.5)";
      ctx.lineWidth = 2;
      ctx.stroke();

      // Simple eyes + mouth so it reads as a face.
      ctx.fillStyle = "#d2a8ff";
      ctx.beginPath();
      ctx.arc(center - 28, center - 10, 6, 0, Math.PI * 2);
      ctx.arc(center + 28, center - 10, 6, 0, Math.PI * 2);
      ctx.fill();

      const mouthHeight = active ? 4 + intensity * 14 : 4;
      ctx.fillStyle = "rgba(210,168,255,0.8)";
      ctx.beginPath();
      ctx.ellipse(center, center + 35, 22, mouthHeight, 0, 0, Math.PI * 2);
      ctx.fill();

      // Particles orbiting when speaking/thinking.
      for (const p of particlesRef.current) {
        p.angle += active ? p.speed * 0.03 * (1 + intensity) : p.speed * 0.01;
        const r = active ? p.radius : p.radius * 0.9;
        const x = center + Math.cos(p.angle) * r;
        const y = center + Math.sin(p.angle) * r;
        ctx.beginPath();
        ctx.fillStyle = active
          ? `rgba(210,168,255,${0.4 + intensity * 0.5})`
          : "rgba(210,168,255,0.25)";
        ctx.arc(x, y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }

      frameRef.current = requestAnimationFrame(render);
    };
    render();

    return () => {
      if (frameRef.current) cancelAnimationFrame(frameRef.current);
    };
  }, []);

  return (
    <div
      className="relative flex items-center justify-center w-full h-full"
      role="img"
      aria-label={`Realistic avatar placeholder, state: ${state}`}
    >
      <canvas ref={canvasRef} style={{ width: 320, height: 320 }} />
      <span className="absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-black/60 px-3 py-1 text-xs font-medium text-[#d2a8ff] backdrop-blur">
        Coming Soon — Full realistic animation
      </span>
    </div>
  );
}
