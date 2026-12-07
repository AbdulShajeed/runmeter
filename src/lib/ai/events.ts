/**
 * What /api/send streams back: one JSON object per line (NDJSON), so the
 * browser can show text as it arrives.
 */
export type SendEvent =
  | { type: "text"; text: string }
  /** Real token counts reported by the provider, sent once when the reply ends. */
  | { type: "usage"; inputTokens: number; outputTokens: number }
  | { type: "error"; message: string };

function isCount(n: unknown): n is number {
  return typeof n === "number" && Number.isFinite(n) && n >= 0;
}

export function encodeEvent(event: SendEvent): string {
  return `${JSON.stringify(event)}\n`;
}

/** Parse one line of the stream. Returns null for blank or unknown lines. */
export function parseEventLine(line: string): SendEvent | null {
  const trimmed = line.trim();
  if (!trimmed) return null;
  try {
    const value = JSON.parse(trimmed) as Record<string, unknown>;
    if (value.type === "text" && typeof value.text === "string") {
      return { type: "text", text: value.text };
    }
    if (
      value.type === "usage" &&
      isCount(value.inputTokens) &&
      isCount(value.outputTokens)
    ) {
      return { type: "usage", inputTokens: value.inputTokens, outputTokens: value.outputTokens };
    }
    if (value.type === "error" && typeof value.message === "string") {
      return { type: "error", message: value.message };
    }
  } catch {
    // Not JSON: ignore the line.
  }
  return null;
}
