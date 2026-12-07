import { describe, expect, it } from "vitest";
import { actualCost, estimateError, resolveUsage } from "./actual";

const model = { inputPerMillion: 2, outputPerMillion: 10 };

describe("resolveUsage", () => {
  it("uses the provider's numbers when they are reported", () => {
    expect(resolveUsage({ inputTokens: 120, outputTokens: 80 }, { inputTokens: 100, outputTokens: 300 })).toEqual({
      inputTokens: 120,
      outputTokens: 80,
      estimated: false,
    });
  });

  it("falls back to the estimate, flagged, when nothing is reported", () => {
    expect(resolveUsage(undefined, { inputTokens: 100, outputTokens: 300 })).toEqual({
      inputTokens: 100,
      outputTokens: 300,
      estimated: true,
    });
  });
});

describe("actualCost", () => {
  it("prices input and output separately", () => {
    const cost = actualCost(model, { inputTokens: 1_000_000, outputTokens: 500_000 });
    expect(cost.inputCost).toBeCloseTo(2);
    expect(cost.outputCost).toBeCloseTo(5);
    expect(cost.totalCost).toBeCloseTo(7);
  });

  it("is zero for a reply that used no tokens", () => {
    expect(actualCost(model, { inputTokens: 0, outputTokens: 0 }).totalCost).toBe(0);
  });

  it("matches a small real-sized reply", () => {
    // 1,200 in and 350 out: 0.0024 + 0.0035
    expect(actualCost(model, { inputTokens: 1200, outputTokens: 350 }).totalCost).toBeCloseTo(0.0059);
  });
});

describe("estimateError", () => {
  it("is positive when the real cost was higher", () => {
    expect(estimateError(0.01, 0.015)).toBeCloseTo(50);
  });

  it("is negative when the real cost was lower", () => {
    expect(estimateError(0.02, 0.01)).toBeCloseTo(-50);
  });

  it("is null when there was no estimate to compare with", () => {
    expect(estimateError(0, 0.01)).toBeNull();
  });
});
