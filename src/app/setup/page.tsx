"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import AvatarPreview from "@/components/avatars/AvatarPreview";
import { useAvatar } from "@/hooks/useAvatar";
import type { AvatarState, AvatarStyle } from "@/types";

/** Grid of the four avatar styles with live demo previews. */
export default function SetupPage() {
  const router = useRouter();
  const { settings, hydrated, avatarOptions, setAvatar } = useAvatar();
  const [selected, setSelected] = useState<AvatarStyle | null>(null);
  const [demoState, setDemoState] = useState<AvatarState>("idle");

  const currentSelection = selected ?? (hydrated ? settings.avatar : null);

  const handleSelect = (style: AvatarStyle) => {
    setSelected(style);
    setAvatar(style);
    // Cycle through demo states briefly to showcase the animation.
    setDemoState("listening");
    setTimeout(() => setDemoState("thinking"), 900);
    setTimeout(() => setDemoState("speaking"), 1800);
    setTimeout(() => setDemoState("idle"), 3200);
  };

  return (
    <main className="min-h-screen bg-[#0d1117] px-6 py-10 text-white">
      <div className="mx-auto max-w-4xl">
        <h1 className="text-2xl font-semibold">Choose your avatar</h1>
        <p className="mt-1 text-sm text-white/50">
          Pick how Copilot appears while you talk. You can change this later
          in Settings.
        </p>

        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2">
          {avatarOptions.map((option) => {
            const isSelected = currentSelection === option.id;
            return (
              <button
                key={option.id}
                onClick={() => handleSelect(option.id)}
                className={`glass-panel flex flex-col items-center rounded-2xl p-5 text-left transition-all duration-200 ${
                  isSelected
                    ? "border-[#58a6ff] ring-2 ring-[#58a6ff]/40"
                    : "hover:border-white/20"
                }`}
              >
                <div className="flex h-64 w-full items-center justify-center overflow-hidden rounded-xl bg-black/20">
                  <AvatarPreview
                    style={option.id}
                    state={isSelected ? demoState : "idle"}
                  />
                </div>
                <div className="mt-4 w-full">
                  <div className="flex items-center justify-between">
                    <h2 className="font-medium">{option.name}</h2>
                    {isSelected && (
                      <span className="rounded-full bg-[#58a6ff]/20 px-2 py-0.5 text-xs text-[#58a6ff]">
                        Selected
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-white/50">
                    {option.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        <div className="mt-10 flex justify-end">
          <button
            onClick={() => router.push("/")}
            disabled={!currentSelection}
            className="rounded-full bg-[#58a6ff] px-6 py-2.5 text-sm font-medium text-[#0d1117] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Continue →
          </button>
        </div>
      </div>
    </main>
  );
}
