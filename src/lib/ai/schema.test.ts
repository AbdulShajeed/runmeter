import { describe, expect, it } from "vitest";
import { FAKE_OPENAI_KEY } from "./test-helpers";
import {
  DEFAULT_MAX_OUTPUT_TOKENS,
  MAX_OUTPUT_TOKENS_LIMIT,
  MAX_PROMPT_CHARS,
  parseSendRequest,
} from "./schema";

const body = { model: "gpt-6-luna", prompt: "Fix the typo in: teh cat" };

describe("parseSendRequest", () => {
  it("accepts a valid request and fills in the default reply limit", () => {
    const result = parseSendRequest(body, FAKE_OPENAI_KEY);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.price.id).toBe("gpt-6-luna");
      expect(result.value.price.provider).toBe("openai");
      expect(result.value.maxOutputTokens).toBe(DEFAULT_MAX_OUTPUT_TOKENS);
      expect(result.value.apiKey).toBe(FAKE_OPENAI_KEY);
    }
  });

  it("keeps a reply limit that is in range", () => {
    const result = parseSendRequest({ ...body, maxOutputTokens: 500 }, FAKE_OPENAI_KEY);
    expect(result.ok && result.value.maxOutputTokens).toBe(500);
  });

  it("rejects an unknown model", () => {
    expect(parseSendRequest({ ...body, model: "gpt-0" }, FAKE_OPENAI_KEY)).toEqual({
      ok: false,
      status: 400,
      message: "Unknown model.",
    });
  });

  it("rejects a missing, blank or oversized prompt", () => {
    const missing = parseSendRequest({ model: body.model }, FAKE_OPENAI_KEY);
    const blank = parseSendRequest({ ...body, prompt: "  \n" }, FAKE_OPENAI_KEY);
    const huge = parseSendRequest({ ...body, prompt: "a".repeat(MAX_PROMPT_CHARS + 1) }, FAKE_OPENAI_KEY);
    for (const r of [missing, blank, huge]) {
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.status).toBe(400);
    }
    expect(!blank.ok && blank.message).toBe("Write a prompt first.");
  });

  it("rejects reply limits that are not whole numbers in range", () => {
    for (const maxOutputTokens of [0, -5, 2.5, MAX_OUTPUT_TOKENS_LIMIT + 1, "100"]) {
      const r = parseSendRequest({ ...body, maxOutputTokens }, FAKE_OPENAI_KEY);
      expect(r.ok).toBe(false);
    }
  });

  it("rejects a body that is not an object", () => {
    expect(parseSendRequest(null, FAKE_OPENAI_KEY).ok).toBe(false);
    expect(parseSendRequest("hello", FAKE_OPENAI_KEY).ok).toBe(false);
  });

  it("asks for a key when the header is missing or blank", () => {
    for (const header of [null, "", "   "]) {
      expect(parseSendRequest(body, header)).toEqual({
        ok: false,
        status: 401,
        message: "Add an API key for this provider in Settings.",
      });
    }
  });

  it("rejects a key for the wrong provider without repeating it", () => {
    const wrong = "sk-ant-api03-abcdefghijklmnopqrstuvwxyz0123456789";
    const r = parseSendRequest(body, wrong);
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.status).toBe(401);
      expect(r.message).not.toContain(wrong);
    }
  });
});
