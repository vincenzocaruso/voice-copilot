/**
 * Helper for calling the GitHub Models inference API
 * (models.inference.ai.azure.com). This lets the Copilot Extension endpoint
 * eventually forward user messages to a real AI model instead of just
 * echoing them back.
 */

export interface GitHubModelsMessage {
  role: string;
  content: string;
}

const GITHUB_MODELS_URL =
  "https://models.inference.ai.azure.com/chat/completions";

/**
 * Calls the GitHub Models chat completions endpoint with the given messages.
 * Returns the raw fetch Response so callers can choose to stream or await
 * the full JSON body.
 */
export async function callGitHubModels(
  messages: GitHubModelsMessage[],
  token: string,
  model: string = "gpt-4o"
): Promise<Response> {
  return fetch(GITHUB_MODELS_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      messages,
      stream: true,
    }),
  });
}
