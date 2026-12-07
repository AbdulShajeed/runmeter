import type { ModelPrice } from "../pricing/models";
import { calculateCost, type CostEstimate } from "./calculate";

export interface Usage {
  inputTokens: number;
  outputTokens: number;
  /** True when the provider reported no usage and Runmeter's estimate was used instead. */
  estimated: boolean;
}

export interface ReportedUsage {
  inputTokens: number;
  outputTokens: number;
}

/**
 * The tokens to bill a reply for: what the provider reported, or, if it
 * reported nothing, Runmeter's own estimates (flagged as estimated).
 */
export function resolveUsage(
  reported: ReportedUsage | undefined,
  estimate: ReportedUsage,
): Usage {
  if (reported) return { ...reported, estimated: false };
  return { ...estimate, estimated: true };
}

/** The cost of a finished reply from its real (or fallback) token counts. */
export function actualCost(
  model: Pick<ModelPrice, "inputPerMillion" | "outputPerMillion">,
  usage: Pick<Usage, "inputTokens" | "outputTokens">,
): CostEstimate {
  return calculateCost(model, usage.inputTokens, usage.outputTokens);
}

/**
 * How far the estimate was from the real cost, as a signed percentage
 * (positive: the real cost was higher). Null when the estimate was zero.
 */
export function estimateError(estimated: number, actual: number): number | null {
  if (estimated === 0) return null;
  return ((actual - estimated) / estimated) * 100;
}
