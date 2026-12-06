import type { ModelPrice } from "../pricing/models";

export interface CostEstimate {
  inputTokens: number;
  outputTokens: number;
  /** Cost of the prompt, in US dollars. */
  inputCost: number;
  /** Cost of the expected reply, in US dollars. */
  outputCost: number;
  /** inputCost + outputCost, in US dollars. */
  totalCost: number;
}

function assertTokens(value: number, label: string): void {
  if (!Number.isFinite(value) || value < 0) {
    throw new RangeError(`${label} must be a non-negative number`);
  }
}

/**
 * Cost of sending `inputTokens` and getting back about `outputTokens`
 * from a model. Prices are per million tokens.
 */
export function calculateCost(
  model: Pick<ModelPrice, "inputPerMillion" | "outputPerMillion">,
  inputTokens: number,
  outputTokens: number,
): CostEstimate {
  assertTokens(inputTokens, "inputTokens");
  assertTokens(outputTokens, "outputTokens");

  const inputCost = (inputTokens / 1_000_000) * model.inputPerMillion;
  const outputCost = (outputTokens / 1_000_000) * model.outputPerMillion;

  return {
    inputTokens,
    outputTokens,
    inputCost,
    outputCost,
    totalCost: inputCost + outputCost,
  };
}

/**
 * Format a dollar amount for display. Tiny amounts keep enough digits to be
 * meaningful (a typical prompt costs a fraction of a cent).
 */
export function formatUsd(amount: number): string {
  if (amount === 0) return "$0.00";
  if (amount < 0.0001) return "<$0.0001";
  if (amount < 0.01) return `$${amount.toFixed(4)}`;
  if (amount < 1) return `$${amount.toFixed(3)}`;
  return `$${amount.toFixed(2)}`;
}
