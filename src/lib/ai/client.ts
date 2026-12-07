import { KEY_HEADER } from "./send-constants";
import { parseEventLine, type SendEvent } from "./events";

export interface SendOptions {
  model: string;
  prompt: string;
  apiKey: string;
  signal?: AbortSignal;
  /** Called for every event as it arrives (text pieces, then maybe an error). */
  onEvent: (event: SendEvent) => void;
  /** Injected in tests; defaults to the global fetch. */
  fetchImpl?: typeof fetch;
}

/**
 * Send a prompt to /api/send and hand each streamed event to onEvent.
 * Throws if the server refuses the request (bad key, bad input) before any
 * text arrives. Errors that happen mid-stream arrive as "error" events.
 */
export async function sendPrompt(options: SendOptions): Promise<void> {
  const { model, prompt, apiKey, signal, onEvent, fetchImpl = fetch } = options;

  const response = await fetchImpl("/api/send", {
    method: "POST",
    headers: { "content-type": "application/json", [KEY_HEADER]: apiKey },
    body: JSON.stringify({ model, prompt }),
    signal,
  });

  if (!response.ok) {
    let message = `The request failed (${response.status}).`;
    try {
      const data = (await response.json()) as { error?: unknown };
      if (typeof data.error === "string") message = data.error;
    } catch {
      // Keep the generic message.
    }
    throw new Error(message);
  }
  if (!response.body) throw new Error("The server sent an empty reply.");

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  const flush = (line: string) => {
    const event = parseEventLine(line);
    if (event) onEvent(event);
  };

  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    lines.forEach(flush);
  }
  buffer += decoder.decode();
  if (buffer) flush(buffer);
}
