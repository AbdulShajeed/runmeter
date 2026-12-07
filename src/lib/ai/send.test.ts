import { describe, expect, it, vi } from "vitest";
import { parseEventLine, type SendEvent } from "./events";
import { handleSend, KEY_HEADER } from "./send";
import { FAKE_OPENAI_KEY, mockModel } from "./test-helpers";

function post(body: unknown, key: string | null = FAKE_OPENAI_KEY) {
  return new Request("http://localhost/api/send", {
    method: "POST",
    headers: key ? { [KEY_HEADER]: key, "content-type": "application/json" } : {},
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

async function events(response: Response): Promise<SendEvent[]> {
  const text = await response.text();
  return text.split("\n").flatMap((line) => parseEventLine(line) ?? []);
}

const valid = { model: "gpt-6-luna", prompt: "Say hello" };

describe("handleSend", () => {
  it("streams the reply as text events", async () => {
    const deps = { createModel: () => mockModel({ chunks: ["Hel", "lo!"] }) };
    const response = await handleSend(post(valid), deps);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("ndjson");
    expect(await events(response)).toEqual([
      { type: "text", text: "Hel" },
      { type: "text", text: "lo!" },
      { type: "usage", inputTokens: 11, outputTokens: 7 },
    ]);
  });

  it("ends the stream with the real token usage reported by the provider", async () => {
    const deps = { createModel: () => mockModel({ chunks: ["a", "b"], inputTokens: 42, outputTokens: 9 }) };
    const list = await events(await handleSend(post(valid), deps));
    expect(list.at(-1)).toEqual({ type: "usage", inputTokens: 42, outputTokens: 9 });
    expect(list.filter((e) => e.type === "usage")).toHaveLength(1);
  });

  it("passes the key, provider and model to the model factory for this call only", async () => {
    const createModel = vi.fn(() => mockModel({ chunks: ["ok"] }));
    await (await handleSend(post(valid), { createModel })).text();
    expect(createModel).toHaveBeenCalledWith("openai", "gpt-6-luna", FAKE_OPENAI_KEY);
  });

  it("returns 401 without calling a provider when the key is missing", async () => {
    const createModel = vi.fn();
    const response = await handleSend(post(valid, null), { createModel });
    expect(response.status).toBe(401);
    expect(createModel).not.toHaveBeenCalled();
  });

  it("returns 400 for invalid JSON and for an invalid request", async () => {
    const createModel = vi.fn();
    const notJson = await handleSend(post("{nope"), { createModel });
    const noPrompt = await handleSend(post({ model: "gpt-6-luna" }), { createModel });
    expect(notJson.status).toBe(400);
    expect(noPrompt.status).toBe(400);
    expect(createModel).not.toHaveBeenCalled();
  });

  it("never logs the key or the prompt", async () => {
    const spies = (["log", "info", "warn", "error", "debug"] as const).map((m) =>
      vi.spyOn(console, m).mockImplementation(() => {}),
    );
    const deps = { createModel: () => mockModel({ chunks: ["done"] }) };
    await (await handleSend(post(valid), deps)).text();
    await (await handleSend(post(valid, "bad"), deps)).text();
    for (const spy of spies) {
      const printed = JSON.stringify(spy.mock.calls);
      expect(printed).not.toContain(FAKE_OPENAI_KEY);
      expect(printed).not.toContain(valid.prompt);
      spy.mockRestore();
    }
  });

  it("removes the key from provider errors before they reach the browser", async () => {
    const deps = {
      createModel: () =>
        mockModel({ chunks: [], fail: new Error(`Incorrect API key provided: ${FAKE_OPENAI_KEY}`) }),
    };
    const response = await handleSend(post(valid), deps);
    const body = await response.text();
    expect(body).not.toContain(FAKE_OPENAI_KEY);
    const [event] = await events(new Response(body));
    expect(event).toEqual({ type: "error", message: "Incorrect API key provided: [key]" });
  });
});
