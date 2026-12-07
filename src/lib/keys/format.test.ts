import { describe, expect, it } from "vitest";
import { checkKeyFormat, maskKey, normalizeKey } from "./format";

const OPENAI = "sk-proj-abcdefghijklmnopqrstuvwxyz0123456789";
const ANTHROPIC = "sk-ant-api03-abcdefghijklmnopqrstuvwxyz0123456789";
const GOOGLE = "AIzaSyA1234567890abcdefghijklmnopqrstuv";

describe("checkKeyFormat", () => {
  it("accepts a well-formed key for each provider", () => {
    expect(checkKeyFormat("openai", OPENAI)).toEqual({ ok: true });
    expect(checkKeyFormat("anthropic", ANTHROPIC)).toEqual({ ok: true });
    expect(checkKeyFormat("google", GOOGLE)).toEqual({ ok: true });
  });

  it("ignores spaces around the key", () => {
    expect(checkKeyFormat("openai", `  ${OPENAI}\n`)).toEqual({ ok: true });
  });

  it("asks for a key when the box is empty", () => {
    expect(checkKeyFormat("openai", "   ")).toEqual({
      ok: false,
      reason: "Paste a key first.",
    });
  });

  it("rejects a key pasted into the wrong provider", () => {
    expect(checkKeyFormat("openai", ANTHROPIC).ok).toBe(false);
    expect(checkKeyFormat("anthropic", OPENAI).ok).toBe(false);
    expect(checkKeyFormat("google", OPENAI).ok).toBe(false);
  });

  it("rejects keys that are too short or contain spaces inside", () => {
    expect(checkKeyFormat("openai", "sk-short").ok).toBe(false);
    expect(checkKeyFormat("google", "AIzaTooShort").ok).toBe(false);
    const inner = checkKeyFormat("openai", "sk-proj-abcdefghij klmnopqrstuvwxyz");
    expect(inner).toEqual({
      ok: false,
      reason: "A key has no spaces or line breaks.",
    });
  });

  it("names the expected prefix in the error", () => {
    const result = checkKeyFormat("anthropic", "nope-nope-nope-nope-nope-nope");
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toContain("sk-ant-");
  });
});

describe("normalizeKey", () => {
  it("trims whitespace", () => {
    expect(normalizeKey("  abc \n")).toBe("abc");
  });
});

describe("maskKey", () => {
  it("keeps the first 4 and last 4 characters", () => {
    expect(maskKey(OPENAI)).toBe("sk-p...6789");
  });

  it("never reveals a short key", () => {
    expect(maskKey("abcd1234")).toBe("********");
    expect(maskKey("abcdefghijkl")).toBe("************");
  });

  it("does not contain the middle of the key", () => {
    expect(maskKey(ANTHROPIC)).not.toContain("abcdefghijklmnop");
  });
});
