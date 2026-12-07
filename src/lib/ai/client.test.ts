import { describe, expect, it } from "vitest";
import { sendPrompt } from "./client";
import { encodeEvent, type SendEvent } from "./events";

function streamOf(...chunks: string[]): Response {
  const encoder = new TextEncoder();
  return new Response(
    new ReadableStream({
      start(controller) {
        chunks.forEach((c) => controller.enqueue(encoder.encode(c)));
        controller.close();
      },
    }),
  );
}

async function run(response: Response | Error) {
  const events: SendEvent[] = [];
  const calls: { url: string; init?: RequestInit }[] = [];
  const fetchImpl: typeof fetch = async (url, init) => {
    calls.push({ url: String(url), init });
    if (response instanceof Error) throw response;
    return response;
  };
  await sendPrompt({
    model: "gpt-6-luna",
    prompt: "hi",
    apiKey: "KEY",
    onEvent: (e) => events.push(e),
    fetchImpl,
  });
  return { events, calls };
}

describe("sendPrompt", () => {
  it("posts the prompt and sends the key in a header, not in the body", async () => {
    const { calls } = await run(streamOf(""));
    expect(calls[0].url).toBe("/api/send");
    const headers = calls[0].init?.headers as Record<string, string>;
    expect(headers["x-runmeter-key"]).toBe("KEY");
    expect(calls[0].init?.body).toBe(JSON.stringify({ model: "gpt-6-luna", prompt: "hi" }));
    expect(String(calls[0].init?.body)).not.toContain("KEY");
  });

  it("delivers text and usage events in order", async () => {
    const { events } = await run(
      streamOf(
        encodeEvent({ type: "text", text: "Hi" }),
        encodeEvent({ type: "usage", inputTokens: 3, outputTokens: 1 }),
      ),
    );
    expect(events).toEqual([
      { type: "text", text: "Hi" },
      { type: "usage", inputTokens: 3, outputTokens: 1 },
    ]);
  });

  it("reassembles events that are split across chunks", async () => {
    const line = encodeEvent({ type: "text", text: "split me" });
    const { events } = await run(streamOf(line.slice(0, 7), line.slice(7)));
    expect(events).toEqual([{ type: "text", text: "split me" }]);
  });

  it("throws the server's message when the request is refused", async () => {
    const refused = Response.json({ error: "Add an API key for this provider in Settings." }, { status: 401 });
    await expect(run(refused)).rejects.toThrow("Add an API key for this provider in Settings.");
  });

  it("throws a generic message when the error body is not JSON", async () => {
    await expect(run(new Response("oops", { status: 502 }))).rejects.toThrow("The request failed (502).");
  });
});
