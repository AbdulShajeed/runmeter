import { estimateTokens } from "../tokens/count";
import {
  MODELS,
  modelsByTier,
  type ModelPrice,
  type Provider,
  type Tier,
} from "../pricing/models";

/** A task is light only if the prompt AND the expected reply are short. */
export const LIGHT_MAX_INPUT_TOKENS = 600;
export const LIGHT_MAX_OUTPUT_TOKENS = 400;

/** Words that usually mean the task needs real reasoning. */
const HEAVY_HINTS = [
  "analyze",
  "analyse",
  "architecture",
  "design a",
  "debug",
  "refactor",
  "prove",
  "step by step",
  "trade-off",
  "tradeoff",
  "strategy",
  "optimize",
  "optimise",
  "root cause",
];

export interface TaskShape {
  prompt: string;
  /** How many tokens of reply you expect. */
  expectedOutputTokens: number;
}

/**
 * True for short, simple jobs like fixing a typo, renaming something or
 * rephrasing a sentence. These do not need the most expensive model.
 */
export function isLightTask({ prompt, expectedOutputTokens }: TaskShape): boolean {
  if (expectedOutputTokens > LIGHT_MAX_OUTPUT_TOKENS) return false;
  if (estimateTokens(prompt) > LIGHT_MAX_INPUT_TOKENS) return false;
  if (prompt.includes("```")) return false;

  const lower = prompt.toLowerCase();
  return !HEAVY_HINTS.some((hint) => lower.includes(hint));
}

/** The tier a task should use by default: light tasks go cheap. */
export function defaultTier(task: TaskShape): Tier {
  return isLightTask(task) ? "light" : "balanced";
}

/**
 * The model to preselect for a task. Light tasks get the provider's light
 * model, everything else gets its balanced one. Returns undefined only if
 * the price list has no model of that tier for the provider.
 */
export function defaultModelFor(
  provider: Provider,
  task: TaskShape,
): ModelPrice | undefined {
  const tier = defaultTier(task);
  return modelsByTier(tier).find((m) => m.provider === provider);
}

/**
 * A cheaper model of the same provider to suggest when the chosen one is
 * more than needed for a light task. Returns undefined if the task is not
 * light or the chosen model is already the cheapest of its provider.
 */
export function cheaperSuggestion(
  chosen: ModelPrice,
  task: TaskShape,
): ModelPrice | undefined {
  if (!isLightTask(task)) return undefined;

  const cheapest = modelsByTier("light").find(
    (m) => m.provider === chosen.provider,
  );
  if (!cheapest || cheapest.id === chosen.id) return undefined;

  const price = (m: ModelPrice) => m.inputPerMillion + m.outputPerMillion;
  return price(cheapest) < price(chosen) ? cheapest : undefined;
}

/** Providers that appear in the price list, in list order. */
export function listProviders(): Provider[] {
  return [...new Set(MODELS.map((m) => m.provider))];
}
