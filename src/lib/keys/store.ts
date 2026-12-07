import { PROVIDERS, type Provider } from "../pricing/models";
import { checkKeyFormat, maskKey, normalizeKey } from "./format";

/** The part of the browser's Storage API that the key store uses. */
export type KeyStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

const PREFIX = "runmeter:key:";

export interface SavedKey {
  provider: Provider;
  masked: string;
}

export type SaveResult = { ok: true; masked: string } | { ok: false; reason: string };

/**
 * One API key per provider, kept in the browser only. Keys are never sent
 * anywhere except to /api/send with a request, which forwards them to the
 * provider and does not store them.
 */
export function createKeyStore(storage: KeyStorage) {
  const slot = (provider: Provider) => `${PREFIX}${provider}`;

  function get(provider: Provider): string | null {
    try {
      return storage.getItem(slot(provider));
    } catch {
      return null;
    }
  }

  return {
    get,

    has(provider: Provider): boolean {
      return get(provider) !== null;
    },

    /** Validate the format, then replace any key saved for the provider. */
    save(provider: Provider, raw: string): SaveResult {
      const check = checkKeyFormat(provider, raw);
      if (!check.ok) return check;
      const key = normalizeKey(raw);
      try {
        storage.setItem(slot(provider), key);
      } catch {
        return { ok: false, reason: "The browser would not save the key (storage is full or blocked)." };
      }
      return { ok: true, masked: maskKey(key) };
    },

    remove(provider: Provider): void {
      try {
        storage.removeItem(slot(provider));
      } catch {
        // Nothing to remove if storage is blocked.
      }
    },

    /** Saved keys in masked form, in provider order. Never returns a full key. */
    list(): SavedKey[] {
      return PROVIDERS.flatMap((provider) => {
        const key = get(provider);
        return key ? [{ provider, masked: maskKey(key) }] : [];
      });
    },
  };
}

export type KeyStore = ReturnType<typeof createKeyStore>;
