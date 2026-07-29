/**
 * CopilotService handles communication with the server-side /api/chat
 * proxy, which in turn talks to the GitHub Models API
 * (models.inference.ai.azure.com). Keeping the GitHub token server-side
 * avoids exposing it to the browser.
 */

import type { ChatMessage } from "@/types";

export interface SendMessageOptions {
  apiKey?: string;
  signal?: AbortSignal;
}

export class CopilotApiError extends Error {}

export class CopilotService {
  private history: ChatMessage[] = [];

  getHistory(): ChatMessage[] {
    return this.history;
  }

  clearHistory() {
    this.history = [];
  }

  addMessage(message: ChatMessage) {
    this.history.push(message);
  }

  /**
   * Sends a user message to the Copilot backend and returns the assistant's
   * reply. Automatically appends both messages to the local conversation
   * history.
   */
  async sendMessage(
    text: string,
    options: SendMessageOptions = {}
  ): Promise<string> {
    const userMessage: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: text,
      createdAt: Date.now(),
    };
    this.addMessage(userMessage);

    const payloadHistory = this.history
      .slice(0, -1)
      .slice(-20) // keep the last 20 turns for context
      .map((m) => ({ role: m.role, content: m.content }));

    const maxRetries = 2;
    let lastError: Error | null = null;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: text,
            history: payloadHistory,
            apiKey: options.apiKey,
          }),
          signal: options.signal,
        });

        const data = await res.json();

        if (!res.ok) {
          throw new CopilotApiError(data?.error ?? `Request failed (${res.status})`);
        }

        const reply: string = data.reply ?? "";
        const assistantMessage: ChatMessage = {
          id: crypto.randomUUID(),
          role: "assistant",
          content: reply,
          createdAt: Date.now(),
        };
        this.addMessage(assistantMessage);
        return reply;
      } catch (err) {
        lastError = err instanceof Error ? err : new Error(String(err));
        if (options.signal?.aborted) break;
        // Simple exponential backoff before retrying.
        if (attempt < maxRetries) {
          await new Promise((r) => setTimeout(r, 500 * (attempt + 1)));
        }
      }
    }

    throw lastError ?? new CopilotApiError("Unknown error contacting Copilot API");
  }
}
