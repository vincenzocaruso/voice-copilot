"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import AvatarPreview from "@/components/avatars/AvatarPreview";
import ConversationPanel from "@/components/ConversationPanel";
import MicrophoneButton from "@/components/MicrophoneButton";
import SettingsDrawer from "@/components/SettingsDrawer";
import StatusIndicator from "@/components/StatusIndicator";
import { useVoice } from "@/hooks/useVoice";
import { useCopilot } from "@/hooks/useCopilot";
import { useAvatar } from "@/hooks/useAvatar";
import type { AvatarState } from "@/types";

export default function HomePage() {
  const { settings, hydrated, avatarOptions, updateSettings } = useAvatar();
  const [settingsOpen, setSettingsOpen] = useState(false);

  const {
    supported: voiceSupported,
    isListening,
    isSpeaking,
    volume,
    transcript,
    interimTranscript,
    voices,
    audioAnalyser,
    startListening,
    stopListening,
    speak,
    clearTranscript,
  } = useVoice({ settings: settings.voice });

  const { messages, isThinking, error, sendMessage } = useCopilot({
    apiKey: settings.apiKey || undefined,
  });

  const lastHandledTranscript = useRef("");

  // When a final transcript arrives, send it to Copilot and speak the reply.
  const handleFinalTranscript = useCallback(
    async (text: string) => {
      if (!text || text === lastHandledTranscript.current) return;
      lastHandledTranscript.current = text;
      clearTranscript();
      const reply = await sendMessage(text);
      if (reply) speak(reply);
    },
    [sendMessage, speak, clearTranscript]
  );

  useEffect(() => {
    if (transcript && !isListening) {
      handleFinalTranscript(transcript);
    }
  }, [transcript, isListening, handleFinalTranscript]);

  const toggleListening = useCallback(() => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  }, [isListening, startListening, stopListening]);

  // Spacebar shortcut to toggle voice, unless typing in an input/textarea.
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.isContentEditable;
      if (e.code === "Space" && !isTyping) {
        e.preventDefault();
        toggleListening();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [toggleListening]);

  const avatarState: AvatarState = isSpeaking
    ? "speaking"
    : isThinking
    ? "thinking"
    : isListening
    ? "listening"
    : "idle";

  const [typedInput, setTypedInput] = useState("");
  const handleTypedSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!typedInput.trim()) return;
    const text = typedInput;
    setTypedInput("");
    const reply = await sendMessage(text);
    if (reply) speak(reply);
  };

  if (!hydrated) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#0d1117] text-white/50">
        Loading…
      </main>
    );
  }

  return (
    <main className="flex min-h-screen flex-col bg-[#0d1117]">
      {/* Header */}
      <header className="flex items-center justify-between border-b border-white/10 px-6 py-4">
        <div className="flex items-center gap-3">
          <span className="text-xl">🎙️</span>
          <h1 className="text-lg font-semibold text-white">Voice Copilot</h1>
        </div>
        <div className="flex items-center gap-3">
          <StatusIndicator state={avatarState} />
          <button
            onClick={() => setSettingsOpen(true)}
            aria-label="Open settings"
            className="rounded-full border border-white/10 p-2 text-white/70 hover:bg-white/10 hover:text-white"
          >
            ⚙️
          </button>
        </div>
      </header>

      {!settings.apiKey && (
        <div className="border-b border-[#d2a8ff]/30 bg-[#d2a8ff]/10 px-6 py-2 text-center text-xs text-[#d2a8ff]">
          No GitHub token configured in Settings. The app will try{" "}
          <code className="rounded bg-white/10 px-1">GITHUB_TOKEN</code>{" "}
          from <code className="rounded bg-white/10 px-1">.env.local</code>{" "}
          instead — add one in{" "}
          <button
            onClick={() => setSettingsOpen(true)}
            className="underline underline-offset-2"
          >
            Settings
          </button>{" "}
          to override it.
        </div>
      )}

      {!voiceSupported && (
        <div className="border-b border-yellow-500/30 bg-yellow-500/10 px-6 py-2 text-center text-xs text-yellow-300">
          Your browser doesn&apos;t support the Web Speech API. Try Chrome or
          Edge for voice input/output, or use the text box below.
        </div>
      )}

      {/* Avatar area (~60% of viewport) */}
      <section className="flex h-[55vh] min-h-[320px] items-center justify-center border-b border-white/10 bg-gradient-to-b from-[#161b22] to-[#0d1117]">
        <AvatarPreview
          style={settings.avatar}
          state={avatarState}
          volume={volume}
          audioAnalyser={audioAnalyser}
        />
      </section>

      {/* Conversation transcript */}
      <section className="flex-1 overflow-hidden">
        <ConversationPanel
          messages={messages}
          interimTranscript={interimTranscript}
        />
      </section>

      {error && (
        <div className="px-6 py-2 text-center text-xs text-red-400">
          {error}
        </div>
      )}

      {/* Controls */}
      <footer className="flex flex-col items-center gap-3 border-t border-white/10 px-6 py-4">
        <form onSubmit={handleTypedSubmit} className="flex w-full max-w-xl gap-2">
          <input
            value={typedInput}
            onChange={(e) => setTypedInput(e.target.value)}
            placeholder="Type a message instead…"
            className="flex-1 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-white placeholder:text-white/30 focus:border-[#58a6ff]/50 focus:outline-none"
          />
          <button
            type="submit"
            className="rounded-full bg-[#58a6ff]/20 px-4 py-2 text-sm text-[#58a6ff] hover:bg-[#58a6ff]/30"
          >
            Send
          </button>
        </form>

        <MicrophoneButton
          isListening={isListening}
          disabled={!voiceSupported}
          onClick={toggleListening}
        />
        <p className="text-xs text-white/30">
          Press <kbd className="rounded bg-white/10 px-1.5 py-0.5">Space</kbd>{" "}
          to toggle voice · <Link href="/setup" className="underline">Change avatar</Link>
        </p>
      </footer>

      <SettingsDrawer
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        settings={settings}
        avatarOptions={avatarOptions}
        voices={voices}
        onUpdate={updateSettings}
      />
    </main>
  );
}
