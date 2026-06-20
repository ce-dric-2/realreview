import { CopilotClient, RuntimeConnection, approveAll } from '@github/copilot-sdk';
import { execSync } from 'node:child_process';

// Server-only shared helper for talking to the local Copilot CLI via the SDK.
// Centralizes CLI path resolution, session lifecycle, and JSON extraction so
// every LLM-backed feature (analysis, product identification, ...) reuses it.

// Resolve the Copilot CLI binary. The SDK otherwise looks for the bundled
// `@github/copilot` npm package, which isn't installed here.
let cachedCliPath: string | null | undefined;
function resolveCliPath(): string | undefined {
  if (cachedCliPath !== undefined) return cachedCliPath ?? undefined;
  if (process.env.COPILOT_CLI_PATH) {
    cachedCliPath = process.env.COPILOT_CLI_PATH;
    return cachedCliPath;
  }
  try {
    const locator = process.platform === 'win32' ? 'where' : 'command -v';
    const out = execSync(`${locator} copilot`, {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    });
    cachedCliPath = out.split(/\r?\n/)[0].trim() || null;
  } catch {
    cachedCliPath = null;
  }
  return cachedCliPath ?? undefined;
}

/**
 * Send a one-shot prompt to the local Copilot CLI and return its text response.
 * Throws if the SDK/CLI is unavailable or returns an empty response, so callers
 * can apply their own fallback.
 *
 * @param model Optional model id (e.g. "claude-haiku-4.5"). Omit to let the SDK
 *   pick its default — use a lightweight model for cheap/fast tasks.
 */
export async function runCopilotPrompt(
  prompt: string,
  timeoutMs = 60_000,
  model?: string
): Promise<string> {
  let client: CopilotClient | undefined;
  try {
    const cliPath = resolveCliPath();
    client = new CopilotClient({
      connection: RuntimeConnection.forStdio(cliPath ? { path: cliPath } : {}),
    });
    const session = await client.createSession({
      onPermissionRequest: approveAll,
      ...(model ? { model } : {}),
    });
    try {
      const response = await session.sendAndWait({ prompt }, timeoutMs);
      const content = response?.data?.content ?? '';
      if (!content) throw new Error('Empty LLM response');
      return content;
    } finally {
      await session.disconnect().catch(() => {});
    }
  } finally {
    await client?.stop().catch(() => {});
  }
}

/** Extract the first JSON object from an LLM response (handles code fences). */
export function extractJson(text: string): unknown {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1] : text;
  const start = candidate.indexOf('{');
  const end = candidate.lastIndexOf('}');
  if (start === -1 || end === -1 || end < start) {
    throw new Error('No JSON object found in LLM response');
  }
  return JSON.parse(candidate.slice(start, end + 1));
}
