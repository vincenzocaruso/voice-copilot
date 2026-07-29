"use client";

import Link from "next/link";
import type { AppSettings, AvatarOption } from "@/types";

interface SettingsDrawerProps {
  open: boolean;
  onClose: () => void;
  settings: AppSettings;
  avatarOptions: AvatarOption[];
  voices: SpeechSynthesisVoice[];
  onUpdate: (partial: Partial<AppSettings>) => void;
}

const LANGUAGES = [
  { code: "en-US", label: "English (US)" },
  { code: "en-GB", label: "English (UK)" },
  { code: "es-ES", label: "Spanish" },
  { code: "fr-FR", label: "French" },
  { code: "de-DE", label: "German" },
  { code: "it-IT", label: "Italian" },
  { code: "ja-JP", label: "Japanese" },
  { code: "pt-BR", label: "Portuguese (Brazil)" },
];

/** Slide-out drawer for avatar, voice, language, rate, API key, and theme settings. */
export default function SettingsDrawer({
  open,
  onClose,
  settings,
  avatarOptions,
  voices,
  onUpdate,
}: SettingsDrawerProps) {
  return (
    <>
      <div
        className={`fixed inset-0 z-40 bg-black/50 transition-opacity duration-200 ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
        onClick={onClose}
        aria-hidden
      />
      <aside
        className={`fixed right-0 top-0 z-50 h-full w-full max-w-sm transform border-l border-white/10 bg-[#0d1117] shadow-2xl transition-transform duration-300 ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
        aria-label="Settings"
      >
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <h2 className="text-lg font-semibold text-white">Settings</h2>
          <button
            onClick={onClose}
            aria-label="Close settings"
            className="rounded-md p-1.5 text-white/60 hover:bg-white/10 hover:text-white"
          >
            ✕
          </button>
        </div>

        <div className="flex h-[calc(100%-64px)] flex-col gap-6 overflow-y-auto px-5 py-5">
          {/* Avatar selection */}
          <section>
            <h3 className="mb-2 text-sm font-medium text-white/80">Avatar</h3>
            <div className="grid grid-cols-2 gap-2">
              {avatarOptions.map((option) => (
                <button
                  key={option.id}
                  onClick={() => onUpdate({ avatar: option.id })}
                  className={`rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                    settings.avatar === option.id
                      ? "border-[#58a6ff] bg-[#58a6ff]/10 text-white"
                      : "border-white/10 bg-white/5 text-white/60 hover:border-white/20"
                  }`}
                >
                  {option.name}
                </button>
              ))}
            </div>
            <Link
              href="/setup"
              className="mt-2 inline-block text-xs text-[#58a6ff] hover:underline"
            >
              Open full avatar picker →
            </Link>
          </section>

          {/* Voice selection */}
          <section>
            <h3 className="mb-2 text-sm font-medium text-white/80">Voice</h3>
            <select
              value={settings.voice.voiceURI ?? ""}
              onChange={(e) =>
                onUpdate({
                  voice: { ...settings.voice, voiceURI: e.target.value || null },
                })
              }
              className="w-full rounded-md border border-white/10 bg-white/5 px-3 py-2 text-sm text-white"
            >
              <option value="">System default</option>
              {voices.map((v) => (
                <option key={v.voiceURI} value={v.voiceURI}>
                  {v.name} ({v.lang})
                </option>
              ))}
            </select>
          </section>

          {/* Language */}
          <section>
            <h3 className="mb-2 text-sm font-medium text-white/80">Language</h3>
            <select
              value={settings.voice.lang}
              onChange={(e) =>
                onUpdate({ voice: { ...settings.voice, lang: e.target.value } })
              }
              className="w-full rounded-md border border-white/10 bg-white/5 px-3 py-2 text-sm text-white"
            >
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.label}
                </option>
              ))}
            </select>
          </section>

          {/* Speech rate */}
          <section>
            <h3 className="mb-2 flex items-center justify-between text-sm font-medium text-white/80">
              <span>Speech rate</span>
              <span className="text-white/50">
                {settings.voice.rate.toFixed(1)}x
              </span>
            </h3>
            <input
              type="range"
              min={0.5}
              max={2}
              step={0.1}
              value={settings.voice.rate}
              onChange={(e) =>
                onUpdate({
                  voice: { ...settings.voice, rate: Number(e.target.value) },
                })
              }
              className="w-full accent-[#58a6ff]"
            />
          </section>

          {/* API key */}
          <section>
            <h3 className="mb-2 text-sm font-medium text-white/80">
              Copilot API key
            </h3>
            <input
              type="password"
              placeholder="Leave blank to use server-side key"
              value={settings.apiKey}
              onChange={(e) => onUpdate({ apiKey: e.target.value })}
              className="w-full rounded-md border border-white/10 bg-white/5 px-3 py-2 text-sm text-white placeholder:text-white/30"
            />
            <p className="mt-1 text-xs text-white/40">
              Stored locally in your browser. Alternatively set{" "}
              <code className="rounded bg-white/10 px-1">COPILOT_API_KEY</code>{" "}
              in <code className="rounded bg-white/10 px-1">.env.local</code>.
            </p>
          </section>

          {/* Theme */}
          <section>
            <h3 className="mb-2 text-sm font-medium text-white/80">Theme</h3>
            <div className="flex gap-2">
              {(["dark", "light"] as const).map((theme) => (
                <button
                  key={theme}
                  onClick={() => onUpdate({ theme })}
                  className={`flex-1 rounded-md border px-3 py-2 text-sm capitalize transition-colors ${
                    settings.theme === theme
                      ? "border-[#58a6ff] bg-[#58a6ff]/10 text-white"
                      : "border-white/10 bg-white/5 text-white/60 hover:border-white/20"
                  }`}
                >
                  {theme}
                </button>
              ))}
            </div>
          </section>
        </div>
      </aside>
    </>
  );
}
