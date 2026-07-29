"use client";

import { useEffect, useRef } from "react";
import type { ChatMessage } from "@/types";

interface ConversationPanelProps {
  messages: ChatMessage[];
  interimTranscript?: string;
}

/**
 * Scrollable conversation transcript. Auto-scrolls to the latest message
 * and shows an in-progress interim transcript bubble while listening.
 */
export default function ConversationPanel({
  messages,
  interimTranscript,
}: ConversationPanelProps) {
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, interimTranscript]);

  if (messages.length === 0 && !interimTranscript) {
    return (
      <div className="flex h-full items-center justify-center text-center text-sm text-white/40">
        Say something, or type below, to start the conversation.
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col gap-3 overflow-y-auto px-4 py-4">
      {messages.map((message) => (
        <div
          key={message.id}
          className={`flex ${
            message.role === "user" ? "justify-end" : "justify-start"
          }`}
        >
          <div
            className={`max-w-[75%] rounded-2xl px-4 py-2 text-sm leading-relaxed shadow-sm backdrop-blur ${
              message.role === "user"
                ? "bg-[#58a6ff]/20 text-white border border-[#58a6ff]/30"
                : "bg-white/5 text-white/90 border border-white/10"
            }`}
          >
            {message.content}
          </div>
        </div>
      ))}

      {interimTranscript && (
        <div className="flex justify-end">
          <div className="max-w-[75%] rounded-2xl border border-[#58a6ff]/20 bg-[#58a6ff]/10 px-4 py-2 text-sm italic text-white/60">
            {interimTranscript}
          </div>
        </div>
      )}

      <div ref={endRef} />
    </div>
  );
}
