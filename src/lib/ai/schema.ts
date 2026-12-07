import { z } from "zod";
import { checkKeyFormat } from "../keys/format";
import { getModel, type ModelPrice } from "../pricing/models";

export const MAX_PROMPT_CHARS = 100_000;
export const DEFAULT_MAX_OUTPUT_TOKENS = 1024;
export const MAX_OUTPUT_TOKENS_LIMIT = 8192;

/** The JSON body of POST /api/send. The API key is not in here: it travels in a header. */
export const sendBodySchema = z.object({
  model: z
    .string({ error: "Pick a model." })
    .refine((id) => getModel(id) !== undefined, { error: "Unknown model." }),
  prompt: z
    .string({ error: "Write a prompt first." })
    .refine((text) => text.trim().length > 0, { error: "Write a prompt first." })
    .max(MAX_PROMPT_CHARS, { error: `The prompt is longer than ${MAX_PROMPT_CHARS.toLocaleString("en-US")} characters.` }),
  maxOutputTokens: z
    .number({ error: "The reply limit must be a number." })
    .int({ error: "The reply limit must be a whole number." })
    .min(1, { error: "The reply limit must be at least 1 token." })
    .max(MAX_OUTPUT_TOKENS_LIMIT, { error: `The reply limit can be at most ${MAX_OUTPUT_TOKENS_LIMIT} tokens.` })
    .optional(),
});

export interface ValidSend {
  price: ModelPrice;
  prompt: string;
  maxOutputTokens: number;
  apiKey: string;
}

export type ParsedSend =
  | { ok: true; value: ValidSend }
  | { ok: false; status: 400 | 401; message: string };

/**
 * Check a /api/send request: the JSON body plus the key header. The error
 * messages never repeat the key.
 */
export function parseSendRequest(body: unknown, keyHeader: string | null): ParsedSend {
  const parsed = sendBodySchema.safeParse(body);
  if (!parsed.success) {
    return { ok: false, status: 400, message: parsed.error.issues[0]?.message ?? "Invalid request." };
  }

  // refine() above guarantees the model exists.
  const price = getModel(parsed.data.model)!;

  const apiKey = keyHeader?.trim() ?? "";
  if (!apiKey) {
    return { ok: false, status: 401, message: "Add an API key for this provider in Settings." };
  }
  const check = checkKeyFormat(price.provider, apiKey);
  if (!check.ok) return { ok: false, status: 401, message: check.reason };

  return {
    ok: true,
    value: {
      price,
      prompt: parsed.data.prompt,
      maxOutputTokens: parsed.data.maxOutputTokens ?? DEFAULT_MAX_OUTPUT_TOKENS,
      apiKey,
    },
  };
}
