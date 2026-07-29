"use client";

import { useEffect, useRef, useState } from "react";
import type { AvatarState } from "@/types";

interface AnimatedAvatar2DProps {
  state: AvatarState;
  volume?: number;
}

/**
 * A friendly 2D robot face built with SVG + CSS animations. Eyes blink
 * periodically, the mouth animates while speaking, and the body gently
 * breathes/pulses while idle.
 */
export default function AnimatedAvatar2D({
  state,
  volume = 0,
}: AnimatedAvatar2DProps) {
  const [blink, setBlink] = useState(false);
  const [mouthOpen, setMouthOpen] = useState(0);
  const frameRef = useRef<number | null>(null);

  // Periodic blinking, independent of state.
  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout>;
    const scheduleBlink = () => {
      const delay = 2500 + Math.random() * 2500;
      timeout = setTimeout(() => {
        setBlink(true);
        setTimeout(() => setBlink(false), 150);
        scheduleBlink();
      }, delay);
    };
    scheduleBlink();
    return () => clearTimeout(timeout);
  }, []);

  // Mouth animation, reacts to volume when speaking, otherwise idles.
  useEffect(() => {
    let t = 0;
    const tick = () => {
      t += 0.15;
      if (state === "speaking") {
        setMouthOpen(0.3 + Math.abs(Math.sin(t * 4)) * 0.7 * (0.5 + volume));
      } else if (state === "thinking") {
        setMouthOpen(0.15 + Math.sin(t) * 0.1);
      } else {
        setMouthOpen(0);
      }
      frameRef.current = requestAnimationFrame(tick);
    };
    tick();
    return () => {
      if (frameRef.current) cancelAnimationFrame(frameRef.current);
    };
  }, [state, volume]);

  const stateColor =
    state === "listening"
      ? "#7ee787"
      : state === "thinking"
      ? "#d2a8ff"
      : "#58a6ff";

  const bodyAnimClass =
    state === "idle" ? "animate-[breathe_3s_ease-in-out_infinite]" : "";

  return (
    <div className="flex items-center justify-center w-full h-full">
      <div
        className={`relative ${bodyAnimClass}`}
        style={{ width: 260, height: 260 }}
        aria-label={`2D avatar, state: ${state}`}
        role="img"
      >
        <svg viewBox="0 0 200 200" width="260" height="260">
          {/* Glow */}
          <circle
            cx="100"
            cy="100"
            r={state === "thinking" ? 92 : 82}
            fill={stateColor}
            opacity={0.12}
            className={
              state === "thinking" ? "animate-[pulseSoft_1.2s_ease-in-out_infinite]" : ""
            }
          />
          {/* Head */}
          <rect
            x="35"
            y="35"
            width="130"
            height="120"
            rx="34"
            fill="#161b22"
            stroke={stateColor}
            strokeWidth="3"
          />
          {/* Antenna */}
          <line x1="100" y1="35" x2="100" y2="15" stroke={stateColor} strokeWidth="3" />
          <circle
            cx="100"
            cy="12"
            r="6"
            fill={stateColor}
            className={
              state === "listening" ? "animate-[pulseSoft_0.8s_ease-in-out_infinite]" : ""
            }
          />
          {/* Eyes */}
          <g>
            <rect
              x="65"
              y="80"
              width="18"
              height={blink ? 2 : 18}
              rx="6"
              fill={stateColor}
              style={{ transition: "height 0.1s ease" }}
            />
            <rect
              x="117"
              y="80"
              width="18"
              height={blink ? 2 : 18}
              rx="6"
              fill={stateColor}
              style={{ transition: "height 0.1s ease" }}
            />
          </g>
          {/* Mouth */}
          <rect
            x="80"
            y={128 - mouthOpen * 10}
            width="40"
            height={6 + mouthOpen * 24}
            rx="6"
            fill={stateColor}
            style={{ transition: "height 0.05s linear, y 0.05s linear" }}
          />
        </svg>
      </div>
    </div>
  );
}
