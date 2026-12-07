import { simulateReadableStream } from "ai";
import { MockLanguageModelV4 } from "ai/test";

/** A fake model that streams `chunks` of text and then reports token usage. */
export function mockModel(opts: {
  chunks: string[];
  inputTokens?: number;
  outputTokens?: number;
  /** Make the stream fail with this error instead of producing text. */
  fail?: Error;
}) {
  const { chunks, inputTokens = 11, outputTokens = 7, fail } = opts;
  return new MockLanguageModelV4({
    doStream: async () => {
      if (fail) throw fail;
      return {
        stream: simulateReadableStream({
          chunks: [
            { type: "text-start", id: "t1" },
            ...chunks.map((delta) => ({ type: "text-delta" as const, id: "t1", delta })),
            { type: "text-end", id: "t1" },
            {
              type: "finish",
              finishReason: { unified: "stop", raw: undefined },
              logprobs: undefined,
              usage: {
                inputTokens: { total: inputTokens, noCache: inputTokens, cacheRead: undefined, cacheWrite: undefined },
                outputTokens: { total: outputTokens, text: outputTokens, reasoning: undefined },
              },
            },
          ],
        }),
      };
    },
  });
}

export const FAKE_OPENAI_KEY = "sk-proj-abcdefghijklmnopqrstuvwxyz0123456789";
