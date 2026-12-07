import { describe, expect, it } from "vitest";
import type { RunEntry } from "./entry";
import { entriesSince, startOfMonth, summarize } from "./totals";

let n = 0;
function entry(overrides: Partial<RunEntry> = {}): RunEntry {
  n += 1;
  return {
    id: `e${n}`,
    at: "2026-12-07T06:30:00.000Z",
    provider: "openai",
    modelId: "gpt-6-luna",
    modelName: "GPT-6 Luna",
    inputTokens: 100,
    outputTokens: 50,
    estimated: false,
    costUsd: 0.01,
    status: "ok",
    promptChars: 300,
    ...overrides,
  };
}

describe("summarize", () => {
  it("is all zeros for an empty log", () => {
    expect(summarize([])).toEqual({
      runs: 0,
      okRuns: 0,
      failedRuns: 0,
      inputTokens: 0,
      outputTokens: 0,
      costUsd: 0,
      estimatedRuns: 0,
      byModel: [],
    });
  });

  it("adds up tokens and cost over successful runs", () => {
    const t = summarize([entry(), entry({ inputTokens: 200, outputTokens: 10, costUsd: 0.02 })]);
    expect(t.okRuns).toBe(2);
    expect(t.inputTokens).toBe(300);
    expect(t.outputTokens).toBe(60);
    expect(t.costUsd).toBeCloseTo(0.03);
  });

  it("counts failed sends as runs but not as tokens or cost", () => {
    const t = summarize([entry(), entry({ status: "failed", inputTokens: 0, outputTokens: 0, costUsd: 0 })]);
    expect(t.runs).toBe(2);
    expect(t.okRuns).toBe(1);
    expect(t.failedRuns).toBe(1);
    expect(t.costUsd).toBeCloseTo(0.01);
  });

  it("counts runs that used the estimate instead of real usage", () => {
    expect(summarize([entry({ estimated: true }), entry()]).estimatedRuns).toBe(1);
  });

  it("groups by model, most expensive first", () => {
    const t = summarize([
      entry({ costUsd: 0.01 }),
      entry({ modelId: "claude-opus-5.5", modelName: "Claude Opus 5.5", provider: "anthropic", costUsd: 0.5 }),
      entry({ costUsd: 0.02 }),
    ]);
    expect(t.byModel).toEqual([
      { modelId: "claude-opus-5.5", modelName: "Claude Opus 5.5", runs: 1, costUsd: 0.5 },
      { modelId: "gpt-6-luna", modelName: "GPT-6 Luna", runs: 2, costUsd: expect.closeTo(0.03) },
    ]);
  });
});

describe("entriesSince", () => {
  const entries = [
    entry({ at: "2026-12-07T06:00:00.000Z" }),
    entry({ at: "2026-12-01T00:00:00.000Z" }),
    entry({ at: "2026-11-30T23:59:59.000Z" }),
  ];

  it("keeps entries at or after the cut-off", () => {
    const kept = entriesSince(entries, new Date("2026-12-01T00:00:00.000Z"));
    expect(kept).toHaveLength(2);
  });

  it("returns nothing when the cut-off is in the future", () => {
    expect(entriesSince(entries, new Date("2027-01-01T00:00:00.000Z"))).toEqual([]);
  });
});

describe("startOfMonth", () => {
  it("returns the first day of the month at midnight", () => {
    const start = startOfMonth(new Date(2026, 11, 17, 15, 45));
    expect(start).toEqual(new Date(2026, 11, 1, 0, 0, 0, 0));
  });
});
