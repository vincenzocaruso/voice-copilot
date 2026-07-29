import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

interface ChatRequestBody {
  message: string;
  history?: { role: "user" | "assistant" | "system"; content: string }[];
  apiKey?: string;
}

/**
 * Server-side proxy for the Copilot / OpenAI-compatible chat completion API.
 *
 * The API key is read from the request body (user-provided in Settings) or
 * falls back to the COPILOT_API_KEY environment variable, so it never has
 * to be shipped to the client bundle.
 */
export async function POST(req: NextRequest) {
  let body: ChatRequestBody;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const apiKey = body.apiKey || process.env.COPILOT_API_KEY;
  const apiUrl =
    process.env.COPILOT_API_URL ||
    "https://api.githubcopilot.com/chat/completions";

  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          "No API key configured. Add COPILOT_API_KEY to .env.local or enter one in Settings.",
      },
      { status: 401 }
    );
  }

  const messages = [
    ...(body.history ?? []),
    { role: "user" as const, content: body.message },
  ];

  try {
    const upstream = await fetch(apiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
        "Copilot-Integration-Id": "vscode-chat",
      },
      body: JSON.stringify({
        messages,
        stream: false,
      }),
    });

    if (!upstream.ok) {
      const errText = await upstream.text();
      return NextResponse.json(
        { error: `Upstream error (${upstream.status}): ${errText}` },
        { status: upstream.status }
      );
    }

    const data = await upstream.json();
    const reply =
      data?.choices?.[0]?.message?.content ??
      data?.choices?.[0]?.text ??
      "Sorry, I didn't get a response from Copilot.";

    return NextResponse.json({ reply });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to reach Copilot API.",
      },
      { status: 502 }
    );
  }
}
