/**
 * What /api/send streams back: one JSON object per line (NDJSON), so the
 * browser can show text as it arrives.
 */
export type SendEvent =
  | { type: "text"; text: string }
  | { type: "error"; message: string };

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
    if (value.type === "error" && typeof value.message === "string") {
      return { type: "error", message: value.message };
    }
  } catch {
    // Not JSON: ignore the line.
  }
  return null;
}
