import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

interface ChatRequestBody {
  message: string;
  history?: { role: "user" | "assistant" | "system"; content: string }[];
  apiKey?: string;
}

const GITHUB_MODELS_URL = "https://models.inference.ai.azure.com/chat/completions";

/**
 * Server-side proxy for the GitHub Models chat completions API
 * (models.inference.ai.azure.com). The token is read from the request body
 * (user-provided in Settings) or falls back to the GITHUB_TOKEN environment
 * variable, so it never has to be shipped to the client bundle.
 */
export async function POST(req: NextRequest) {
  let body: ChatRequestBody;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const token = body.apiKey || process.env.GITHUB_TOKEN;

  if (!token) {
    return NextResponse.json(
      {
        error:
          "No GitHub token configured. Add GITHUB_TOKEN to .env.local or enter one in Settings.",
      },
      { status: 401 }
    );
  }

  const messages = [
    ...(body.history ?? []),
    { role: "user" as const, content: body.message },
  ];

  try {
    const authHeader = "Bearer " + token;
    const upstream = await fetch(GITHUB_MODELS_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: authHeader,
      },
      body: JSON.stringify({
        model: "gpt-4o",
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
      "Sorry, I didn't get a response from GitHub Models.";

    return NextResponse.json({ reply });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to reach GitHub Models API.",
      },
      { status: 502 }
    );
  }
}
