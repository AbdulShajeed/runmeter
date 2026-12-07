/**
 * Price list of AI models, in US dollars per one million tokens.
 *
 * Standard (non-batch) API prices at the short-context tier. Checked on
 * PRICES_CHECKED_ON against the providers' own pricing pages:
 *
 *   OpenAI     https://platform.openai.com/docs/pricing
 *   Anthropic  https://platform.claude.com/docs/en/about-claude/pricing
 *   Google     https://ai.google.dev/gemini-api/docs/pricing
 *
 * Prices change often. Update the numbers and PRICES_CHECKED_ON together.
 */

/** Date (YYYY-MM-DD) the prices below were last checked. */
export const PRICES_CHECKED_ON = "2026-12-06";

export type Provider = "openai" | "anthropic" | "google";

/**
 * How capable (and expensive) a model is meant to be:
 * light for quick, simple tasks, balanced for everyday work and
 * strong for hard problems.
 */
export type Tier = "light" | "balanced" | "strong";

export interface ModelPrice {
  /** Stable id, the same as the provider's model name. */
  id: string;
  name: string;
  provider: Provider;
  tier: Tier;
  /** USD per 1,000,000 input (prompt) tokens. */
  inputPerMillion: number;
  /** USD per 1,000,000 output (reply) tokens. */
  outputPerMillion: number;
  /** Where the price was read. */
  source: string;
}

const OPENAI = "https://platform.openai.com/docs/pricing";
const ANTHROPIC = "https://platform.claude.com/docs/en/about-claude/pricing";
const GOOGLE = "https://ai.google.dev/gemini-api/docs/pricing";

export const MODELS: readonly ModelPrice[] = [
  // OpenAI, standard pricing, short context.
  {
    id: "gpt-6-luna",
    name: "GPT-6 Luna",
    provider: "openai",
    tier: "light",
    inputPerMillion: 0.1,
    outputPerMillion: 0.5,
    source: OPENAI,
  },
  {
    id: "gpt-6.2-sol",
    name: "GPT-6.2 Sol",
    provider: "openai",
    tier: "balanced",
    inputPerMillion: 2,
    outputPerMillion: 10,
    source: OPENAI,
  },
  {
    id: "gpt-6.2-astra",
    name: "GPT-6.2 Astra",
    provider: "openai",
    tier: "strong",
    inputPerMillion: 8,
    outputPerMillion: 40,
    source: OPENAI,
  },

  // Anthropic, base input and output tokens. Haiku 5.5 is the price for
  // prompts up to 100,000 tokens.
  {
    id: "claude-haiku-5.5",
    name: "Claude Haiku 5.5",
    provider: "anthropic",
    tier: "light",
    inputPerMillion: 0.1,
    outputPerMillion: 0.5,
    source: ANTHROPIC,
  },
  {
    id: "claude-sonnet-5.5",
    name: "Claude Sonnet 5.5",
    provider: "anthropic",
    tier: "balanced",
    inputPerMillion: 2,
    outputPerMillion: 10,
    source: ANTHROPIC,
  },
  {
    id: "claude-opus-5.5",
    name: "Claude Opus 5.5",
    provider: "anthropic",
    tier: "strong",
    inputPerMillion: 4,
    outputPerMillion: 20,
    source: ANTHROPIC,
  },

  // Google Gemini API, paid tier, standard. Output includes thinking tokens.
  {
    id: "gemini-3.5-flash-lite",
    name: "Gemini 3.5 Flash-Lite",
    provider: "google",
    tier: "light",
    inputPerMillion: 0.3,
    outputPerMillion: 2.5,
    source: GOOGLE,
  },
  {
    id: "gemini-4-neon",
    name: "Gemini 4 Neon",
    provider: "google",
    tier: "balanced",
    inputPerMillion: 3,
    outputPerMillion: 15,
    source: GOOGLE,
  },
  {
    id: "gemini-4-carbon",
    name: "Gemini 4 Carbon",
    provider: "google",
    tier: "strong",
    inputPerMillion: 4,
    outputPerMillion: 20,
    source: GOOGLE,
  },
];

/** Every provider, in display order. */
export const PROVIDERS: readonly Provider[] = ["openai", "anthropic", "google"];

export const PROVIDER_LABELS: Record<Provider, string> = {
  openai: "OpenAI",
  anthropic: "Anthropic",
  google: "Google",
};

/** Find a model by id, or undefined if it is not in the list. */
export function getModel(id: string): ModelPrice | undefined {
  return MODELS.find((m) => m.id === id);
}

/** All models of one tier, cheapest first by total of input and output price. */
export function modelsByTier(tier: Tier): ModelPrice[] {
  return MODELS.filter((m) => m.tier === tier).sort(
    (a, b) =>
      a.inputPerMillion +
      a.outputPerMillion -
      (b.inputPerMillion + b.outputPerMillion),
  );
}
