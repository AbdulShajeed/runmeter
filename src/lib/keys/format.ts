import { PROVIDER_LABELS, type Provider } from "../pricing/models";

/**
 * Shape checks for API keys. These only catch typos and pasting the wrong
 * key into the wrong box; they cannot tell whether a key is valid or has
 * credit. The provider decides that on the first send.
 */

const PATTERNS: Record<Provider, RegExp> = {
  // sk-..., sk-proj-... (but not Anthropic's sk-ant-...)
  openai: /^sk-(?!ant-)[A-Za-z0-9_-]{20,}$/,
  // sk-ant-api03-...
  anthropic: /^sk-ant-[A-Za-z0-9_-]{20,}$/,
  // AIza followed by 35 characters
  google: /^AIza[A-Za-z0-9_-]{35}$/,
};

const EXAMPLES: Record<Provider, string> = {
  openai: "sk-...",
  anthropic: "sk-ant-...",
  google: "AIza...",
};

export type KeyCheck = { ok: true } | { ok: false; reason: string };

/** Surrounding whitespace is easy to paste by accident, so it is dropped. */
export function normalizeKey(raw: string): string {
  return raw.trim();
}

export function checkKeyFormat(provider: Provider, raw: string): KeyCheck {
  const key = normalizeKey(raw);
  if (!key) return { ok: false, reason: "Paste a key first." };
  if (/\s/.test(key)) {
    return { ok: false, reason: "A key has no spaces or line breaks." };
  }
  if (!PATTERNS[provider].test(key)) {
    return {
      ok: false,
      reason: `That does not look like a valid ${PROVIDER_LABELS[provider]} key. They start with ${EXAMPLES[provider]}`,
    };
  }
  return { ok: true };
}

/**
 * Show enough of a key to recognise it without exposing it:
 * the first 4 and last 4 characters, e.g. "sk-p...a1b2".
 */
export function maskKey(key: string): string {
  if (key.length <= 12) return "*".repeat(key.length);
  return `${key.slice(0, 4)}...${key.slice(-4)}`;
}
