import { describe, expect, it } from "vitest";
import { calculateCost, formatUsd } from "./calculate";

const model = { inputPerMillion: 2, outputPerMillion: 10 };

describe("calculateCost", () => {
  it("prices input and output tokens separately", () => {
    const result = calculateCost(model, 1_000_000, 1_000_000);
    expect(result.inputCost).toBe(2);
    expect(result.outputCost).toBe(10);
    expect(result.totalCost).toBe(12);
  });

  it("scales linearly with token counts", () => {
    const result = calculateCost(model, 2_500, 500);
    expect(result.inputCost).toBeCloseTo(0.005, 10);
    expect(result.outputCost).toBeCloseTo(0.005, 10);
    expect(result.totalCost).toBeCloseTo(0.01, 10);
  });

  it("returns zero for zero tokens", () => {
    const result = calculateCost(model, 0, 0);
    expect(result.totalCost).toBe(0);
  });

  it("keeps the token counts it was given", () => {
    const result = calculateCost(model, 123, 45);
    expect(result.inputTokens).toBe(123);
    expect(result.outputTokens).toBe(45);
  });

  it("makes output more expensive than input for the same tokens", () => {
    const result = calculateCost(model, 1_000, 1_000);
    expect(result.outputCost).toBeGreaterThan(result.inputCost);
  });

  it("rejects negative or non-finite token counts", () => {
    expect(() => calculateCost(model, -1, 0)).toThrow(RangeError);
    expect(() => calculateCost(model, 0, -5)).toThrow(RangeError);
    expect(() => calculateCost(model, Number.NaN, 0)).toThrow(RangeError);
    expect(() => calculateCost(model, 0, Infinity)).toThrow(RangeError);
  });
});

describe("formatUsd", () => {
  it("formats zero and very small amounts", () => {
    expect(formatUsd(0)).toBe("$0.00");
    expect(formatUsd(0.00001)).toBe("<$0.0001");
  });

  it("uses more digits for fractions of a cent", () => {
    expect(formatUsd(0.00123)).toBe("$0.0012");
  });

  it("uses three digits under a dollar and two above", () => {
    expect(formatUsd(0.1234)).toBe("$0.123");
    expect(formatUsd(12.345)).toBe("$12.35");
  });
});
