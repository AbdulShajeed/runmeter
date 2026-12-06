import { describe, expect, it } from "vitest";
import { estimateTokens } from "./count";

describe("estimateTokens", () => {
  it("returns 0 for an empty string and for whitespace only", () => {
    expect(estimateTokens("")).toBe(0);
    expect(estimateTokens("  \t  ")).toBe(0);
  });

  it("charges one token per 4 letters, at least one per word", () => {
    expect(estimateTokens("cat")).toBe(1);
    expect(estimateTokens("test")).toBe(1);
    expect(estimateTokens("hello")).toBe(2);
    expect(estimateTokens("a b c")).toBe(3);
  });

  it("counts punctuation as separate tokens", () => {
    expect(estimateTokens("Hello, world!")).toBe(6);
    expect(estimateTokens("don't")).toBe(3);
    expect(estimateTokens("snake_case")).toBe(4);
  });

  it("charges one token per 3 digits", () => {
    expect(estimateTokens("7")).toBe(1);
    expect(estimateTokens("123")).toBe(1);
    expect(estimateTokens("2026")).toBe(2);
    expect(estimateTokens("1234567")).toBe(3);
  });

  it("charges one token per line break", () => {
    expect(estimateTokens("a\nb")).toBe(3);
    expect(estimateTokens("a\n\nb")).toBe(4);
  });

  it("charges one token per CJK character", () => {
    expect(estimateTokens("日本語")).toBe(3);
    expect(estimateTokens("hi 日本")).toBe(3);
  });

  it("counts an emoji as one token and accented letters as letters", () => {
    expect(estimateTokens("👍")).toBe(1);
    expect(estimateTokens("café")).toBe(1);
  });

  it("grows as text grows", () => {
    const short = "Summarise this article in three bullet points.";
    const long = `${short} ${short} ${short}`;
    expect(estimateTokens(long)).toBeGreaterThan(estimateTokens(short));
    expect(estimateTokens(long)).toBe(estimateTokens(short) * 3);
  });

  it("stays within a sensible range for ordinary English", () => {
    const text =
      "The quick brown fox jumps over the lazy dog while the rest of the pack looks on.";
    const tokens = estimateTokens(text);
    // 80 characters is about 16 to 24 tokens for common tokenizers.
    expect(tokens).toBeGreaterThanOrEqual(16);
    expect(tokens).toBeLessThanOrEqual(26);
  });
});
