import { z } from "zod";

/**
 * One saved send. The prompt and the reply are NOT stored, only how big
 * the prompt was, so the log stays small and private.
 */
export const runEntrySchema = z.object({
  id: z.string().min(1),
  /** When the send started, ISO 8601. */
  at: z.iso.datetime(),
  provider: z.enum(["openai", "anthropic", "google"]),
  modelId: z.string().min(1),
  modelName: z.string().min(1),
  inputTokens: z.number().int().nonnegative(),
  outputTokens: z.number().int().nonnegative(),
  /** True when the provider reported no usage and the numbers are Runmeter's estimate. */
  estimated: z.boolean(),
  /** Cost in US dollars; 0 for a failed send. */
  costUsd: z.number().nonnegative(),
  status: z.enum(["ok", "failed"]),
  promptChars: z.number().int().nonnegative(),
});

export type RunEntry = z.infer<typeof runEntrySchema>;

/** What a caller supplies; the log adds the id and the time. */
export type NewRunEntry = Omit<RunEntry, "id" | "at">;
