import { streamText, type LanguageModel } from "ai";
import { getModel, type Provider } from "../pricing/models";
import { createModel } from "./providers";
import { encodeEvent } from "./events";

/** Header that carries the caller's own API key for this one request. */
export const KEY_HEADER = "x-runmeter-key";

const NDJSON = { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store" };

export interface SendDeps {
  createModel: (provider: Provider, modelId: string, apiKey: string) => LanguageModel;
}

const defaultDeps: SendDeps = { createModel };

function problem(status: number, message: string): Response {
  return Response.json({ error: message }, { status, headers: { "cache-control": "no-store" } });
}

/**
 * Send one prompt to the chosen model and stream the reply back.
 *
 * The API key comes in a header, is used for this call and is never logged
 * or stored. Error text from the provider can echo part of a key, so any
 * occurrence of the key is removed before it reaches the browser.
 */
export async function handleSend(
  request: Request,
  deps: SendDeps = defaultDeps,
): Promise<Response> {
  const apiKey = request.headers.get(KEY_HEADER)?.trim();
  if (!apiKey) return problem(401, "Add an API key for this provider in Settings.");

  let body: { model?: unknown; prompt?: unknown };
  try {
    body = await request.json();
  } catch {
    return problem(400, "The request body must be JSON.");
  }

  const price = typeof body.model === "string" ? getModel(body.model) : undefined;
  if (!price) return problem(400, "Unknown model.");
  if (typeof body.prompt !== "string" || !body.prompt.trim()) {
    return problem(400, "Write a prompt first.");
  }

  const redact = (text: string) => text.split(apiKey).join("[key]");

  const result = streamText({
    model: deps.createModel(price.provider, price.id, apiKey),
    prompt: body.prompt,
    maxRetries: 0,
  });

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: Parameters<typeof encodeEvent>[0]) =>
        controller.enqueue(encoder.encode(encodeEvent(event)));
      try {
        for await (const part of result.stream) {
          if (part.type === "text-delta") {
            send({ type: "text", text: part.text });
          } else if (part.type === "error") {
            const message = part.error instanceof Error ? part.error.message : "The provider returned an error.";
            send({ type: "error", message: redact(message) });
          }
        }
      } catch (error) {
        const message = error instanceof Error ? error.message : "The request failed.";
        send({ type: "error", message: redact(message) });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, { headers: NDJSON });
}
