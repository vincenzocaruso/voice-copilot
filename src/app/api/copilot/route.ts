import { NextRequest } from "next/server";
import { createDoneEvent, createTextEvent } from "@copilot-extensions/preview-sdk";

export const runtime = "nodejs";

const VOICE_COPILOT_APP_URL = "https://voice-copilot-app.azurewebsites.net";

interface CopilotChatMessage {
  role: string;
  content: string;
}

interface CopilotRequestBody {
  messages?: CopilotChatMessage[];
}

/**
 * GitHub Copilot Extension agent endpoint. GitHub calls this route with a
 * POST request whenever a user chats with `@voice-copilot` in Copilot Chat.
 * It must respond with a Server-Sent Events (SSE) stream in the chat
 * completion chunk format Copilot expects.
 *
 * For now this returns a simple acknowledgement pointing the user to the
 * full voice-copilot web app. A future iteration can forward the message to
 * GitHub Models (see src/services/github-models.ts) for a real AI reply.
 */
export async function POST(req: NextRequest) {
  let body: CopilotRequestBody;
  try {
    body = await req.json();
  } catch {
    body = {};
  }

  const messages = body.messages ?? [];
  const userMessage = messages.at(-1)?.content ?? "";

  const responseText = `🎙️ **Voice Copilot**\n\nI received your message: "${userMessage}"\n\nFor the full voice interaction experience with avatar, visit:\n👉 [Voice Copilot App](${VOICE_COPILOT_APP_URL})\n\nThere you can:\n- 🗣️ Talk to me using your microphone\n- 👁️ See my animated avatar respond\n- 🎧 Hear my responses spoken aloud\n\n*Voice Copilot - Your AI with a voice and a face*`;

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    start(controller) {
      controller.enqueue(encoder.encode(createTextEvent(responseText)));
      controller.enqueue(encoder.encode(createDoneEvent()));
      controller.close();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
