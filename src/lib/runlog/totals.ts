import type { RunEntry } from "./entry";

export interface ModelTotal {
  modelId: string;
  modelName: string;
  runs: number;
  costUsd: number;
}

export interface Totals {
  runs: number;
  okRuns: number;
  failedRuns: number;
  inputTokens: number;
  outputTokens: number;
  costUsd: number;
  /** How many of the successful runs used Runmeter's estimate instead of real usage. */
  estimatedRuns: number;
  /** Per model, most expensive first. */
  byModel: ModelTotal[];
}

/** Sum a list of entries. Failed sends count as runs but add no tokens or cost. */
export function summarize(entries: readonly RunEntry[]): Totals {
  const totals: Totals = {
    runs: entries.length,
    okRuns: 0,
    failedRuns: 0,
    inputTokens: 0,
    outputTokens: 0,
    costUsd: 0,
    estimatedRuns: 0,
    byModel: [],
  };
  const models = new Map<string, ModelTotal>();

  for (const e of entries) {
    if (e.status === "failed") {
      totals.failedRuns += 1;
      continue;
    }
    totals.okRuns += 1;
    totals.inputTokens += e.inputTokens;
    totals.outputTokens += e.outputTokens;
    totals.costUsd += e.costUsd;
    if (e.estimated) totals.estimatedRuns += 1;

    const m = models.get(e.modelId) ?? { modelId: e.modelId, modelName: e.modelName, runs: 0, costUsd: 0 };
    m.runs += 1;
    m.costUsd += e.costUsd;
    models.set(e.modelId, m);
  }

  totals.byModel = [...models.values()].sort((a, b) => b.costUsd - a.costUsd || a.modelName.localeCompare(b.modelName));
  return totals;
}

/** Entries at or after `since` (inclusive). */
export function entriesSince(entries: readonly RunEntry[], since: Date): RunEntry[] {
  return entries.filter((e) => new Date(e.at).getTime() >= since.getTime());
}

/** Midnight at the start of the given date's month, in the browser's local time. */
export function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}
