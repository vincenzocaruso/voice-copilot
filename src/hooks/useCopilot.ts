"use client";

import { useCallback, useRef, useState } from "react";
import { CopilotService } from "@/services/copilot";
import type { ChatMessage } from "@/types";

interface UseCopilotOptions {
  apiKey?: string;
}

export function useCopilot({ apiKey }: UseCopilotOptions = {}) {
  const serviceRef = useRef<CopilotService>(new CopilotService());
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isThinking, setIsThinking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sendMessage = useCallback(
    async (text: string): Promise<string | null> => {
      if (!text.trim()) return null;
      setError(null);
      setIsThinking(true);

      // Optimistically show the user message immediately.
      const userMessage: ChatMessage = {
        id: crypto.randomUUID(),
        role: "user",
        content: text,
        createdAt: Date.now(),
      };
      setMessages((prev) => [...prev, userMessage]);

      try {
        const reply = await serviceRef.current.sendMessage(text, { apiKey });
        const assistantMessage: ChatMessage = {
          id: crypto.randomUUID(),
          role: "assistant",
          content: reply,
          createdAt: Date.now(),
        };
        setMessages((prev) => [...prev, assistantMessage]);
        return reply;
      } catch (err) {
        const message = err instanceof Error ? err.message : "Unknown error";
        setError(message);
        return null;
      } finally {
        setIsThinking(false);
      }
    },
    [apiKey]
  );

  const clearConversation = useCallback(() => {
    serviceRef.current.clearHistory();
    setMessages([]);
    setError(null);
  }, []);

  return { messages, isThinking, error, sendMessage, clearConversation };
}
