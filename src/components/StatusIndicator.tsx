"use client";

import type { AvatarState } from "@/types";

interface StatusIndicatorProps {
  state: AvatarState;
}

const STATE_META: Record<AvatarState, { label: string; color: string }> = {
  idle: { label: "Idle", color: "bg-white/30" },
  listening: { label: "Listening…", color: "bg-[#7ee787]" },
  thinking: { label: "Thinking…", color: "bg-[#d2a8ff]" },
  speaking: { label: "Speaking…", color: "bg-[#58a6ff]" },
};

/** Small pill showing the current conversation state (idle/listening/thinking/speaking). */
export default function StatusIndicator({ state }: StatusIndicatorProps) {
  const meta = STATE_META[state];
  return (
    <div className="flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-white/70 backdrop-blur">
      <span
        className={`h-2 w-2 rounded-full ${meta.color} ${
          state !== "idle" ? "animate-pulse" : ""
        }`}
      />
      {meta.label}
    </div>
  );
}
