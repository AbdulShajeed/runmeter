import { beforeEach, describe, expect, it } from "vitest";
import type { NewRunEntry } from "./entry";
import { createRunLog, MAX_ENTRIES, RUN_LOG_KEY, type LogStorage } from "./store";

function memoryStorage(): LogStorage & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
    removeItem: (k) => void data.delete(k),
  };
}

const sample: NewRunEntry = {
  provider: "openai",
  modelId: "gpt-6-luna",
  modelName: "GPT-6 Luna",
  inputTokens: 120,
  outputTokens: 80,
  estimated: false,
  costUsd: 0.00005,
  status: "ok",
  promptChars: 400,
};

describe("createRunLog", () => {
  let storage: ReturnType<typeof memoryStorage>;
  let counter: number;
  let log: ReturnType<typeof createRunLog>;

  beforeEach(() => {
    storage = memoryStorage();
    counter = 0;
    log = createRunLog(storage, {
      newId: () => `id-${++counter}`,
      now: () => new Date(Date.UTC(2026, 11, 7, 6, 30, counter)),
    });
  });

  it("starts empty", () => {
    expect(log.list()).toEqual([]);
  });

  it("adds an id and a time to each entry", () => {
    const saved = log.add(sample);
    expect(saved).toMatchObject({ ...sample, id: "id-1" });
    expect(saved?.at).toBe("2026-12-07T06:30:01.000Z");
    expect(log.list()).toEqual([saved]);
  });

  it("lists the newest entry first", () => {
    log.add(sample);
    log.add({ ...sample, modelId: "claude-haiku-5.5", modelName: "Claude Haiku 5.5", provider: "anthropic" });
    expect(log.list().map((e) => e.id)).toEqual(["id-2", "id-1"]);
  });

  it("keeps entries between sessions", () => {
    log.add(sample);
    const again = createRunLog(storage);
    expect(again.list()).toHaveLength(1);
  });

  it("never stores the prompt or the reply text", () => {
    log.add(sample);
    const raw = storage.data.get(RUN_LOG_KEY) ?? "";
    expect(Object.keys(JSON.parse(raw)[0]).sort()).toEqual(
      ["at", "costUsd", "estimated", "id", "inputTokens", "modelId", "modelName", "outputTokens", "promptChars", "provider", "status"],
    );
  });

  it("drops the oldest entries beyond the limit", () => {
    for (let i = 0; i < MAX_ENTRIES + 3; i++) log.add(sample);
    const list = log.list();
    expect(list).toHaveLength(MAX_ENTRIES);
    expect(list[0].id).toBe(`id-${MAX_ENTRIES + 3}`);
    expect(list.at(-1)?.id).toBe("id-4");
  });

  it("skips entries that are damaged or in an old format", () => {
    log.add(sample);
    const good = JSON.parse(storage.data.get(RUN_LOG_KEY)!)[0];
    storage.data.set(RUN_LOG_KEY, JSON.stringify([good, { id: "x" }, null, { ...good, costUsd: -1 }]));
    expect(log.list()).toEqual([good]);
  });

  it("treats unreadable storage as an empty log", () => {
    storage.data.set(RUN_LOG_KEY, "{not json");
    expect(log.list()).toEqual([]);
    storage.data.set(RUN_LOG_KEY, '{"an":"object"}');
    expect(log.list()).toEqual([]);
  });

  it("clears the log", () => {
    log.add(sample);
    log.clear();
    expect(log.list()).toEqual([]);
    expect(storage.data.has(RUN_LOG_KEY)).toBe(false);
  });

  it("refuses an invalid entry instead of saving it", () => {
    expect(() => log.add({ ...sample, inputTokens: -1 })).toThrow();
    expect(log.list()).toEqual([]);
  });

  it("returns null and does not throw when storage is full", () => {
    const full = createRunLog({
      getItem: () => null,
      setItem: () => {
        throw new Error("QuotaExceededError");
      },
      removeItem: () => {},
    });
    expect(full.add(sample)).toBeNull();
  });
});
