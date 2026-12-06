import { describe, expect, it } from "vitest";
import { getModel } from "../pricing/models";
import {
  cheaperSuggestion,
  defaultModelFor,
  defaultTier,
  isLightTask,
  listProviders,
} from "./route";

const short = (prompt: string, expectedOutputTokens = 100) => ({
  prompt,
  expectedOutputTokens,
});

describe("isLightTask", () => {
  it("treats a short prompt with a short reply as light", () => {
    expect(isLightTask(short("Fix the typo in: 'recieve the file'"))).toBe(true);
  });

  it("is not light when the expected reply is long", () => {
    expect(isLightTask(short("Write a poem", 2_000))).toBe(false);
  });

  it("is not light when the prompt is long", () => {
    expect(isLightTask(short("word ".repeat(1_500)))).toBe(false);
  });

  it("is not light when the prompt contains a code block", () => {
    expect(isLightTask(short("Rename x:\n```ts\nconst x = 1\n```"))).toBe(false);
  });

  it("is not light when the prompt asks for heavy reasoning", () => {
    expect(isLightTask(short("Debug why my server crashes"))).toBe(false);
    expect(isLightTask(short("Explain this STEP BY STEP"))).toBe(false);
  });

  it("allows replies right at the limit", () => {
    expect(isLightTask(short("Rephrase this sentence.", 400))).toBe(true);
    expect(isLightTask(short("Rephrase this sentence.", 401))).toBe(false);
  });
});

describe("defaultTier", () => {
  it("sends light tasks to the light tier and others to balanced", () => {
    expect(defaultTier(short("Fix this typo"))).toBe("light");
    expect(defaultTier(short("Design a database schema"))).toBe("balanced");
  });
});

describe("defaultModelFor", () => {
  it("picks each provider's light model for light tasks", () => {
    const task = short("Capitalise this title");
    expect(defaultModelFor("openai", task)?.id).toBe("gpt-6-luna");
    expect(defaultModelFor("anthropic", task)?.id).toBe("claude-haiku-5.5");
    expect(defaultModelFor("google", task)?.id).toBe("gemini-3.5-flash-lite");
  });

  it("picks the balanced model for everything else", () => {
    const task = short("Refactor my module", 800);
    expect(defaultModelFor("anthropic", task)?.tier).toBe("balanced");
  });

  it("never picks a model from another provider", () => {
    for (const provider of listProviders()) {
      expect(defaultModelFor(provider, short("Fix typo"))?.provider).toBe(
        provider,
      );
    }
  });
});

describe("cheaperSuggestion", () => {
  it("suggests the light model when a strong one is chosen for a light task", () => {
    const strong = getModel("claude-opus-5.5")!;
    expect(cheaperSuggestion(strong, short("Fix this typo"))?.id).toBe(
      "claude-haiku-5.5",
    );
  });

  it("suggests nothing when the task is not light", () => {
    const strong = getModel("claude-opus-5.5")!;
    expect(cheaperSuggestion(strong, short("Debug this crash"))).toBeUndefined();
  });

  it("suggests nothing when the cheapest model is already chosen", () => {
    const light = getModel("gpt-6-luna")!;
    expect(cheaperSuggestion(light, short("Fix this typo"))).toBeUndefined();
  });
});
