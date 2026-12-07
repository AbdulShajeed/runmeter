import { beforeEach, describe, expect, it } from "vitest";
import { createKeyStore, type KeyStorage } from "./store";

const OPENAI = "sk-proj-abcdefghijklmnopqrstuvwxyz0123456789";
const ANTHROPIC = "sk-ant-api03-abcdefghijklmnopqrstuvwxyz0123456789";

function memoryStorage(): KeyStorage & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
    removeItem: (k) => void data.delete(k),
  };
}

describe("createKeyStore", () => {
  let storage: ReturnType<typeof memoryStorage>;
  let store: ReturnType<typeof createKeyStore>;

  beforeEach(() => {
    storage = memoryStorage();
    store = createKeyStore(storage);
  });

  it("starts empty", () => {
    expect(store.list()).toEqual([]);
    expect(store.has("openai")).toBe(false);
    expect(store.get("openai")).toBeNull();
  });

  it("saves a valid key and returns it masked", () => {
    const result = store.save("openai", `  ${OPENAI} `);
    expect(result).toEqual({ ok: true, masked: "sk-p...6789" });
    expect(store.get("openai")).toBe(OPENAI);
    expect(store.has("openai")).toBe(true);
  });

  it("does not save a key with a bad format", () => {
    const result = store.save("openai", ANTHROPIC);
    expect(result.ok).toBe(false);
    expect(store.has("openai")).toBe(false);
    expect(storage.data.size).toBe(0);
  });

  it("keeps one key per provider and replaces the old one", () => {
    store.save("openai", OPENAI);
    store.save("anthropic", ANTHROPIC);
    store.save("openai", "sk-proj-zyxwvutsrqponmlkjihgfedcba9876543210");
    expect(store.get("openai")).toBe("sk-proj-zyxwvutsrqponmlkjihgfedcba9876543210");
    expect(store.get("anthropic")).toBe(ANTHROPIC);
    expect(storage.data.size).toBe(2);
  });

  it("lists only masked keys, in provider order", () => {
    store.save("anthropic", ANTHROPIC);
    store.save("openai", OPENAI);
    const list = store.list();
    expect(list).toEqual([
      { provider: "openai", masked: "sk-p...6789" },
      { provider: "anthropic", masked: "sk-a...6789" },
    ]);
    expect(JSON.stringify(list)).not.toContain("abcdefghij");
  });

  it("removes a key without touching the others", () => {
    store.save("openai", OPENAI);
    store.save("anthropic", ANTHROPIC);
    store.remove("openai");
    expect(store.has("openai")).toBe(false);
    expect(store.has("anthropic")).toBe(true);
  });

  it("reports a failure instead of throwing when storage is blocked", () => {
    const blocked = createKeyStore({
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("blocked");
      },
      removeItem: () => {
        throw new Error("blocked");
      },
    });
    expect(blocked.save("openai", OPENAI).ok).toBe(false);
    expect(blocked.get("openai")).toBeNull();
    expect(blocked.list()).toEqual([]);
    expect(() => blocked.remove("openai")).not.toThrow();
  });
});
